# fftconvolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/conv-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/conv-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fftconvolve(a: number[], b: number[], mode?: ConvMode, axes?: readonly number[]): number[]
fftconvolve(a: number[][], b: number[][], mode?: ConvMode, axes?: readonly number[]): number[][]
fftconvolve(a: unknown, b: unknown, mode?: ConvMode, axes?: readonly number[]): unknown
fftconvolve(a: unknown, b: unknown, mode: ConvMode = 'full', axes?: readonly number[]): unknown
```

**See Also:** [`cconv`](../c-1/cconv.md) · [`convmtx`](../c-2/convmtx.md) · [`convn`](../c-2/convn.md) · [`corrmtx`](../c-2/corrmtx.md) · [`fftfilt`](fftfilt.md) · [`filter2`](filter2.md) · [`oaconvolve`](../n-o/oaconvolve.md) · [`xcorr2`](../w-y/xcorr2.md)
<!-- END GENERATED -->

FFT-based N-dimensional convolution.

## Details

- `fftconvolve(a, b, mode?, axes?)` convolves with the exact FFT, matching `scipy.signal.fftconvolve`.
- The mode is `'full'` (default), `'same'` or `'valid'`; `axes` restricts the convolution to the given axes.

## Examples

### Basic Examples

```ts
fftconvolve([1, 2], [1, 1]); // => [1, 3, 2]
```

## See Also

[`oaconvolve`](../n-o/oaconvolve.md) picks the overlap-add blocks for unequal lengths.
