# matconv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
matconv(image: Image2D, kernel: Image2D, options: MatconvOptions = {}): Image2D
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md)
<!-- END GENERATED -->

Convolves a 2-D image with a kernel matrix, keeping the image size (Mathcad `matconv`).

## Details

- `matconv(image, kernel, options?)` convolves with the kernel centre at `floor(size / 2)` and output the same size as the image.
- `options.mode` is any boundary mode (`'constant'` with `cval` 0 by default, plus `'nearest'`, `'reflect'`, `'mirror'`, `'wrap'`), matching the SciPy naming.
- The kernel must fit; it is not padded or truncated.

## Examples

### Basic Examples

A 1x1 kernel is the identity.

```ts
matconv(
  [
    [1, 2],
    [3, 4],
  ],
  [[1]]
); // => [[1,2],[3,4]]
```

### Scope

A horizontal 1x3 box kernel at the delta row.

```ts
matconv(
  [
    [0, 0, 0],
    [0, 9, 0],
    [0, 0, 0],
  ],
  [[1, 1, 1]]
); // => [[0,0,0],[9,9,9],[0,0,0]]
```

## See Also

[`funconv`](../f/funconv.md) builds the kernel from a function, and [`matdeconv`](matdeconv.md) inverts a blur.
