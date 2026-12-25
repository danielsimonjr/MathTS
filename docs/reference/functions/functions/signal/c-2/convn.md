# convn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/conv-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/conv-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
convn(a: number[], b: number[], mode?: ConvMode): number[]
convn(a: number[][], b: number[][], mode?: ConvMode): number[][]
convn(a: unknown, b: unknown, mode?: ConvMode): unknown
convn(a: unknown, b: unknown, mode: ConvMode = 'full'): unknown
```

**See Also:** [`cconv`](../c-1/cconv.md) · [`convmtx`](convmtx.md) · [`corrmtx`](corrmtx.md) · [`fftconvolve`](../f-1/fftconvolve.md) · [`fftfilt`](../f-1/fftfilt.md) · [`filter2`](../f-1/filter2.md) · [`oaconvolve`](../n-o/oaconvolve.md) · [`xcorr2`](../w-y/xcorr2.md)
<!-- END GENERATED -->

N-dimensional linear convolution.

## Details

- `convn(a, b, mode?)` convolves arrays of any rank, direct for small inputs and with the exact FFT for larger ones, matching MATLAB `convn`.
- The mode is `'full'` (default), `'same'` or `'valid'`.

## Examples

### Basic Examples

```ts
convn([1, 2], [1, 1]); // => [1, 3, 2]
```

## See Also

[`conv2`](conv2.md) is the 2-D form, and [`cconv`](../c-1/cconv.md) is the circular form.
