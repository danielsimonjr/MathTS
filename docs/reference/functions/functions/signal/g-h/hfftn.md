# hfftn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
hfftn(x: number[] | ComplexSplit<number[]>, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): number[]
hfftn(x: number[][] | ComplexSplit<number[][]>, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): number[][]
hfftn(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): unknown
hfftn(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): unknown
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](hfft.md) · [`hfft2`](hfft2.md) · [`ifft2`](../i-1/ifft2.md) · [`ifftn`](../i-1/ifftn.md)
<!-- END GENERATED -->

N-D Hermitian FFT.

## Details

- `hfftn(x, s?, axes?, norm?)` transforms the Hermitian-symmetric N-D half-spectrum into the real array, matching `scipy.fft.hfftn`.

## Examples

### Basic Examples

```ts
hfftn([
  [
    [1, 2],
    [2, 0],
  ],
]).length; // => 1
```

## See Also

[`ihfftn`](../i-1/ihfftn.md) is its inverse.
