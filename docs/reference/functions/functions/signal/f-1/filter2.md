# filter2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/conv-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/conv-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
filter2(h: unknown, x: unknown, mode: ConvMode = 'same'): number[][]
```

**See Also:** [`cconv`](../c-1/cconv.md) · [`convmtx`](../c-2/convmtx.md) · [`convn`](../c-2/convn.md) · [`corrmtx`](../c-2/corrmtx.md) · [`fftconvolve`](fftconvolve.md) · [`fftfilt`](fftfilt.md) · [`oaconvolve`](../n-o/oaconvolve.md) · [`xcorr2`](../w-y/xcorr2.md)
<!-- END GENERATED -->

2-D FIR filter of a matrix.

## Details

- `filter2(h, x, mode?)` rotates the kernel `h` by 180 degrees and applies the 2-D convolution `conv2(x, rot180(h), mode)`, matching MATLAB `filter2`; the mode defaults to `'same'`.

## Examples

### Basic Examples

```ts
filter2(
  [
    [1, 0],
    [0, 1],
  ],
  [
    [1, 2],
    [3, 4],
  ]
); // => [[1, 2], [3, 5]]
```

## See Also

[`conv2`](../c-2/conv2.md) is the convolution it runs on.
