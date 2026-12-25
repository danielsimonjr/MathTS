# replaceGray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
replaceGray(image: NDImage, low: number, high: number, value: number): NDImage
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md)
<!-- END GENERATED -->

Replaces every pixel value in `[low, high]` (Mathcad `replace`; the plain name is taken by text and list functions).

## Details

- `replaceGray(image, low, high, value)` sets each pixel in the closed range `[low, high]` to `value` and leaves the rest unchanged.
- `low` must not exceed `high`, and all three parameters must be numbers.

## Examples

### Basic Examples

```ts
replaceGray([[0, 5, 9]], 4, 9, 1); // => [[0,1,1]]
```

## See Also

[`mask`](../m/mask.md) zeroes pixels outside a mask, and [`replaceImageValue`](../r/replaceImageValue.md) replaces one exact value.
