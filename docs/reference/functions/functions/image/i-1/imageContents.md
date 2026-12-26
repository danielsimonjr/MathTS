# imageContents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-objects/providers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-objects/providers.ts)

**Surfaces:** functions export

**Usage**

```ts
function imageContents(
  image: RasterImage,
  detect: ImageProviders['detect']
): Promise<ImageDetection[]>;
```

**See Also:** [`currentImage`](../c/currentImage.md) · [`imageCases`](imageCases.md) · [`imageIdentify`](../i-2/imageIdentify.md) · [`imageSynthesize`](../i-3/imageSynthesize.md)
<!-- END GENERATED -->

Rank detected image regions by confidence.

## Details

Provide a detector that returns labels, scores between 0 and 1, and boxes with exclusive bottom and right edges. Out-of-frame boxes raise a RangeError.

## Examples

### Basic Examples

```ts
const detections = await imageContents([[0, 1]], async () => [
  { label: 'light', score: 1, bounds: [0, 1, 1, 2] },
]);
detections[0].bounds; // => [0, 1, 1, 2]
```
