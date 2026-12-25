# ifft2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
ifft2(x: number[][] | ComplexSplit<number[][]>, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: number[][]; im: number[][] }
ifft2(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
ifft2(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifftn`](ifftn.md)
<!-- END GENERATED -->

2-D inverse FFT.

## Details

- `ifft2(x, s?, axes?, norm?)` inverts `fft2` along the last two axes by default, matching `numpy.fft.ifft2`.

## Examples

### Basic Examples

```ts
const f = fft2([
  [1, 2],
  [3, 4],
]);
ifft2(f).re; // => [[1, 2], [3, 4]]
```

## See Also

[`fft2`](../f-1/fft2.md) is the forward transform.
