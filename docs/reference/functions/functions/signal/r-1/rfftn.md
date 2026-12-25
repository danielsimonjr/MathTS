# rfftn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
rfftn(x: number[], sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: number[]; im: number[] }
rfftn(x: number[][], sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: number[][]; im: number[][] }
rfftn(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
rfftn(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](../i-1/ifft2.md)
<!-- END GENERATED -->

N-dimensional real FFT.

## Details

- `rfftn(x, s?, axes?, norm?)` runs the real FFT along the last transformed axis and the complex FFT along the others, keeping the non-redundant bin range, matching `numpy.fft.rfftn`.
- The result is `{ re, im }`.

## Examples

### Basic Examples

```ts
rfftn([
  [
    [1, 2],
    [3, 4],
  ],
]).re; // => [[[10, -2], [-4, 0]]]
```

## See Also

[`irfftn`](../i-3/irfftn.md) inverts it.
