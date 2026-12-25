# centsmooth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
centsmooth(image: Image2D, options: MatconvOptions = {}): Image2D
```

**See Also:** [`blend`](../b-1/blend.md) · [`cnvxhull`](cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md) · [`hist2d`](../h/hist2d.md)
<!-- END GENERATED -->

Centre-weighted 3x3 smoothing filter (Mathcad `centsmooth`).

## Details

- `centsmooth(image, options?)` convolves with the kernel `[[0.1, 0.1, 0.1], [0.1, 0.2, 0.1], [0.1, 0.1, 0.1]]` (unit sum, centre weight double).
- The default boundary mode is `'nearest'` (MATLAB `'replicate'`); `options` carries `{ mode, cval }` like [`matconv`](../m/matconv.md).

## Examples

### Basic Examples

```ts
centsmooth([
  [0, 0, 0],
  [0, 100, 0],
  [0, 0, 0],
]); // => [[10,10,10],[10,20,10],[10,10,10]]
```

### Properties & Relations

[`matconv`](../m/matconv.md) with the same kernel reproduces this exactly.

## See Also

[`matconv`](../m/matconv.md) applies any kernel with the same boundary options.
