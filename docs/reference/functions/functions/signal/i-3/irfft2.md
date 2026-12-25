# irfft2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
irfft2(spec: ComplexSplit<number[][]>, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): number[][]
irfft2(spec: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): unknown
irfft2(spec: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): unknown
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](../i-1/ifft2.md)
<!-- END GENERATED -->

2-D inverse real FFT.

## Details

- `irfft2(spec, s?, axes?, norm?)` rebuilds the real matrix from the `rfft2` half-spectrum, matching `numpy.fft.irfft2`.

## Examples

### Basic Examples

```ts
irfft2([
  [1, 2],
  [3, 4],
]); // => [[2.5, -0.5], [-1, 0]]
```

## See Also

[`rfft2`](../r-1/rfft2.md) is the forward transform.
