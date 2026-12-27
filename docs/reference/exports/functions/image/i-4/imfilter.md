# imfilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-spatial/nd-convolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-spatial/nd-convolve.ts)

**Surfaces:** functions export

**Usage**

```ts
imfilter(image: NDImage, kernel: NDImage, options?: ImfilterOptions): NDImage
```

**See Also:** [`convolveND`](../c/convolveND.md) · [`correlateND`](../c/correlateND.md) · [`ndConvolve`](../n-q/ndConvolve.md) · [`ndCorrelate`](../n-q/ndCorrelate.md)
<!-- END GENERATED -->

MATLAB-style N-D image filtering with boundary padding and output size choice (MATLAB `imfilter`).

## Details

- `imfilter(image, kernel, options?)` correlates (default `method: 'corr'`, like MATLAB `imfilter`) or convolves (`'conv'` flips the kernel) with a kernel of the same rank as the image.
- Options: `outputSize` (`'same'` (default) or `'full'`), and `padding` — a numeric fill (default `0`, MATLAB's zero padding) or a mode name (`'symmetric'`, `'replicate'`, `'circular'`, ...).
- A 2-D kernel on an `H x W x C` color image filters each channel independently.
- Rank mismatch between image and kernel throws.

## Examples

### Basic Examples

A 2x2 averaging kernel with zero padding (MATLAB's default).

```ts
imfilter(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  [
    [1, 1],
    [1, 1],
  ]
); // => [[12,16,9],[24,28,15],[15,17,9]]
```

### Options

`'replicate'` padding matches MATLAB's `'replicate'` boundary.

```ts
imfilter(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  [
    [1, 1],
    [1, 1],
  ],
  { padding: 'replicate' }
); // => [[12,16,18],[24,28,30],[30,34,36]]
```

`'full'` output grows by the kernel size minus one.

```ts
imfilter(
  [
    [1, 2],
    [3, 4],
  ],
  [[1, 1]],
  { outputSize: 'full' }
); // => [[1,3,2],[3,7,4]]
```

### Properties and Relations

`method: 'conv'` flips the kernel; on a symmetric impulse row the shifted row shows the kernel in order.

```ts
imfilter(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  [[1, 2, 3]],
  { method: 'conv', padding: 0 }
); // => [[0,0,0],[1,2,3],[0,0,0]]
```

## See Also

[`ndConvolve`](../n-q/ndConvolve.md) is the SciPy-style surface with [`mode`](../../../statistics/api-bindings/b-s/mode.md)/`origin`, and [`imboxfilt`](../i-3/imboxfilt.md) is the fast box special case.
