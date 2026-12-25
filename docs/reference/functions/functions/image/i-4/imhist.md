# imhist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
imhist(image: NDImage, levels: number = 256): number[]
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md)
<!-- END GENERATED -->

Counts of the integer gray levels `0..levels - 1` (Mathcad `imhist`).

## Details

- `imhist(image, levels?)` counts pixels of each integer level and returns a count vector of length `levels` (default `256`).
- Every pixel must be an integer in `[0, levels - 1]`; a float or out-of-range value throws.

## Examples

### Basic Examples

```ts
imhist([[0, 2, 2]], 4); // => [1,0,2,0]
```

## See Also

[`imhist2`](imhist2.md) bins fractional values over an arbitrary range, and [`hist2d`](../h/hist2d.md) pairs two images.
