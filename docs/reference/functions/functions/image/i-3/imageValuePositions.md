# imageValuePositions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
imageValuePositions(img: RasterImage, value: PixelData | 'min' | 'max', distance: number = 0): [number, number][]
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Counts positions holding a value within a tolerance (Wolfram `ImageValuePositions` count form).

## Details

- `imageValuePositions(img, value, tolerance?)` collects the positions where the pixel matches within `tolerance`; the example probes the returned list's length.

## Examples

### Basic Examples

Two pixels hold the value 1.

```ts
imageValuePositions(
  [
    [1, 2],
    [1, 0],
  ],
  1,
  0
).length; // => 2
```

## See Also

[`pixelValuePositions`](../n-q/pixelValuePositions.md) is the raw form.
