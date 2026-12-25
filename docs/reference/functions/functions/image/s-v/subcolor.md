# subcolor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
subcolor(image: Image3D, component: Image2D | number, channel: number): Image3D
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md)
<!-- END GENERATED -->

Substitutes one colour component of an image (Mathcad `subcolor`).

## Details

- `subcolor(image, component, channel)` writes `component` into channel `index` (0-based) of an `H x W x C` image and returns the rest unchanged.
- `component` is an `H x W` plane matching the image height and width, or a single number applied to the whole channel; an out-of-range channel index throws.
- The image layout has `C` on the LAST axis (`H x W x C`, row-major nested arrays), matching the other color functions of this package.

## Examples

### Basic Examples

```ts
subcolor([[[1, 2, 3]]], [[9]], 2); // => [[[1,2,9]]]
```

### Scope

A number replaces the whole channel.

```ts
subcolor([[[1, 2, 3]]], 7, 1); // => [[[1,7,3]]]
```

## See Also

[`rgbToHsv`](../r/rgbToHsv.md) and friends convert channels collectively, and [`extractColorPlane`](../d-e/extractColorPlane.md) pulls one plane out.
