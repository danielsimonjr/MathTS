# cconv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/conv-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/conv-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
cconv(a: unknown, b: unknown, n?: number): number[]
```

**See Also:** [`convmtx`](../c-2/convmtx.md) · [`convn`](../c-2/convn.md) · [`corrmtx`](../c-2/corrmtx.md) · [`fftconvolve`](../f-1/fftconvolve.md) · [`fftfilt`](../f-1/fftfilt.md) · [`filter2`](../f-1/filter2.md) · [`oaconvolve`](../n-o/oaconvolve.md) · [`xcorr2`](../w-y/xcorr2.md)
<!-- END GENERATED -->

Circular convolution of two signals.

## Details

- `cconv(a, b, n?)` convolves the two 1-D signals modulo `n`, matching MATLAB `cconv`; the length `n` defaults to `a.length + b.length - 1`, which is the linear convolution.
- Inputs longer than `n` wrap before the transform.

## Examples

### Basic Examples

```ts
cconv([1, 2, 3], [1, 1]); // => [1, 3, 5, 3]
```

## See Also

[`convn`](../c-2/convn.md) convolves linearly in N dimensions.
