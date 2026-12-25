# pixelValuePositions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
pixelValuePositions(img: RasterImage, value: PixelData, distance: number = 0): [number, number][]
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Positions holding a value (Wolfram `PixelValuePositions`).

## Details

- `pixelValuePositions(img, value, tolerance?)` returns the `[row, column]` list of pixels within `tolerance` (default `0`) of `value`, channel-wise for colour images.

## Examples

### Basic Examples

Both `1` pixels of the label image.

```ts
pixelValuePositions(
  [
    [1, 2],
    [1, 0],
  ],
  1
); // => [[0,0],[1,0]]
```

## See Also

[`imageValuePositions`](../i-3/imageValuePositions.md) is the scaled variant.
