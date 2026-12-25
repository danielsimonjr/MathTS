# equalize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
equalize(image: NDImage, levels: number = 256): NDImage
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md) · [`hist2d`](../h/hist2d.md)
<!-- END GENERATED -->

Histogram equalization of an integer gray image (Mathcad `equalize`).

## Details

- `equalize(image, levels?)` maps level `g` to `round((levels - 1) * cdf(g))`, where `cdf(g)` is the fraction of pixels at or below `g` (default `levels` is 256).
- Every pixel must be an integer in `[0, levels - 1]`, or the call throws; the output keeps integer levels.

## Examples

### Basic Examples

```ts
equalize([[0, 0, 3, 3]], 4); // => [[2,2,3,3]]
```

### Properties & Relations

[`histeq`](../h/histeq.md) is the MATLAB counterpart on `[0, 1]` floating-point images.

## See Also

[`histeq`](../h/histeq.md) equalizes `[0, 1]` images toward uniform levels.
