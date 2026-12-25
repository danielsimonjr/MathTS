# imhist2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
imhist2(image: NDImage, bins: number, range: readonly [number, number] = [0, 256]): number[]
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md)
<!-- END GENERATED -->

Histogram with equal bins over an arbitrary gray range (Mathcad `imhist2`).

## Details

- `imhist2(image, bins, range?)` bins pixel values into `bins` equal-width bins over `range` (default `[0, 256]`); the last bin is closed at `high`.
- Values outside the range are not counted; a non-increasing range or non-positive `bins` throws.

## Examples

### Basic Examples

```ts
imhist2([[0, 1, 2.5, 5]], 3, [0, 6]); // => [2,1,1]
```

## See Also

[`imhist`](imhist.md) counts integer levels one by one, and [`hist2d`](../h/hist2d.md) makes a joint histogram of two images.
