# conv2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/correlation/conv.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/correlation/conv.ts)

**Surfaces:** functions export

**Usage**

```ts
conv2(imageInput: NativeMatrixInput<number[][]>, kernelInput: NativeMatrixInput<number[][]>, mode: ConvMode = 'full'): number[][]
```

<!-- END GENERATED -->

2-D convolution of an image with a kernel.

## Details

- `conv2(image, kernel, mode?)` convolves two 2-D arrays: direct for small inputs, and with the FFT for large ones.
- The mode is `'full'` (default), `'same'` (size of the image) or `'valid'` (only full overlaps).

## Examples

### Basic Examples

```ts
conv2(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0],
    [0, 1],
  ]
); // => [[1, 2, 0], [3, 5, 2], [0, 3, 4]]
```

## See Also

[`correlate2d`](correlate2d.md) correlates the kernel without flipping it.
