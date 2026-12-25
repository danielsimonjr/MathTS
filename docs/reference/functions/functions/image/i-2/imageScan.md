# imageScan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
imageScan(fn: (pixel: PixelData, position: [number, number]) => void, img: RasterImage): void
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Walks every pixel without rebuilding (Wolfram `ImageScan` analogue).

## Details

- `imageScan(fn, img)` calls `fn(pixel, [row, column])` in row-major order and returns `undefined`; the callback accumulates through a closure.

## Examples

### Basic Examples

Total of all pixels computed through a scan.

```ts
var total = 0;
imageScan(
  function (v) {
    total += v;
  },
  [[1, 2]]
);
total; // => 3
```

## See Also

[`imageApply`](../i-1/imageApply.md) builds a new image instead of accumulating.
