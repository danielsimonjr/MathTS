# invertimage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
invertimage(image: NDImage, maxValue: number = 255): NDImage
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md)
<!-- END GENERATED -->

Photographic negative `maxValue - v` (Mathcad `invertimage`).

## Details

- `invertimage(image, maxValue?)` subtracts every pixel from the full-scale value, which defaults to `255` (Mathcad stores gray levels `0..255`).
- Works on any-rank N-D numeric arrays; there is no saturation, so negative results can leave the gray range.

## Examples

### Basic Examples

```ts
invertimage([
  [0, 100],
  [255, 10],
]); // => [[255,155],[0,245]]
```

### Options

A `maxValue` of 10 inverts a `0..10` image.

```ts
invertimage([[0, 10]], 10); // => [[10,0]]
```

## See Also

[`imcomplement`](../i-3/imcomplement.md) is the MATLAB form with `[0, 1]` floating-point defaults.
