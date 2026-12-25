# hfft2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
hfft2(x: number[][] | ComplexSplit<number[][]>, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): number[][]
hfft2(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): unknown
hfft2(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): unknown
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](hfft.md) · [`hfftn`](hfftn.md) · [`ifft2`](../i-1/ifft2.md) · [`ifftn`](../i-1/ifftn.md)
<!-- END GENERATED -->

2-D Hermitian FFT.

## Details

- `hfft2(x, s?, axes?, norm?)` transforms the Hermitian-symmetric 2-D half-spectrum into the real matrix, matching `scipy.fft.hfft2`.

## Examples

### Basic Examples

```ts
hfft2([
  [1, 2],
  [2, 0],
]).length; // => 2
```

## See Also

[`ihfft2`](../i-1/ihfft2.md) is its inverse.
