# randomImage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
randomImage(distribution: RandomImageDistribution = 1, size: number | readonly [number, number] = [150, 150], options: RandomImageOptions = {}): RasterImage
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Random-pixel image (Wolfram `RandomImage`).

## Details

- `randomImage(distribution?, size?, options?)` draws each pixel from a distribution (a number sets the uniform `[0, d]`, other named distributions map to their families); `size` is `[width, height]` (default `[150, 150]`), and `options.channels` and `options.seed` tune the sample.

## Examples

### Basic Examples

A seeded draw keeps the requested raster shape (2 wide, 3 tall here).

```ts
randomImage(1, [2, 3], { seed: 1 }).length; // => 3
```

## See Also

[`imnoise`](../i-4/imnoise.md) perturbs an existing image instead.
