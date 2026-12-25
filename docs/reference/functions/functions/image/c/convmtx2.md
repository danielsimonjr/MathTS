# convmtx2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-core/geometry-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-core/geometry-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
convmtx2(H: Image2D, mOrDims: number | readonly [number, number], n?: number): Image2D
```

**See Also:** [`centerOfMass`](centerOfMass.md)
<!-- END GENERATED -->

2-D convolution matrix for kernel `H` acting on an `m x n` image, in MATLAB `convmtx2` layout.

## Details

- `convmtx2(H, [m, n])` (or `convmtx2(H, m, n)`) returns `T` of shape `((p + m - 1)(q + n - 1)) x (m * n)` for a `p x q` kernel, so `T @ x` reproduces `conv2(H, X)` for `x = X(:)` in MATLAB column-major order.
- The matrix is dense: `T` grows as `O((p + m)(q + n) * m * n)`, so build it only for small tiles; FFT convolution via [`imfilter`](../i-4/imfilter.md) or [`ndConvolve`](../n-q/ndConvolve.md) is the fast path for large images.
- Kernel rows map through `H(hr, hc)` at output row `(c + hc) * (p + m - 1) + (r + hr)` for pixel column index `colIdx = c * m + r` — the MATLAB column-major convention, not row-major `r * n + c`.

## Examples

### Basic Examples

```ts
convmtx2(
  [
    [1, 1],
    [1, 1],
  ],
  1,
  2
); // => [[1,0],[1,0],[1,1],[1,1],[0,1],[0,1]]
```

### Properties & Relations

The matrix shape is `((p + m - 1)(q + n - 1)) x (m * n)`.

```ts
convmtx2(
  [
    [1, 2],
    [3, 4],
  ],
  [2, 2]
).length; // => 9
convmtx2(
  [
    [1, 2],
    [3, 4],
  ],
  [2, 2]
)[0].length; // => 4
```

## See Also

[`ndConvolve`](../n-q/ndConvolve.md) and [`imfilter`](../i-4/imfilter.md) convolve without materialising a matrix, which is the fast path for real images.
