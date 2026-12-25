# xcorr2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/conv-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/conv-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
xcorr2(a: unknown, b: unknown): number[][]
```

**See Also:** [`cconv`](../c-1/cconv.md) · [`convmtx`](../c-2/convmtx.md) · [`convn`](../c-2/convn.md) · [`corrmtx`](../c-2/corrmtx.md) · [`fftconvolve`](../f-1/fftconvolve.md) · [`fftfilt`](../f-1/fftfilt.md) · [`filter2`](../f-1/filter2.md) · [`oaconvolve`](../n-o/oaconvolve.md)
<!-- END GENERATED -->

2-D cross-correlation of two matrices.

## Details

- `xcorr2(a, b)` computes the full 2-D cross-correlation as `conv2(a, rot180(b))`, so the result has the shape `(rows(a) + rows(b) - 1) x (cols(a) + cols(b) - 1)`, matching MATLAB `xcorr2`.

## Examples

### Basic Examples

```ts
xcorr2([[1, 1]], [[1, 1]]); // => [[1, 2, 1]]
```

## See Also

[`correlate2d`](../c-2/correlate2d.md) is the SciPy correlation of the same shape.
