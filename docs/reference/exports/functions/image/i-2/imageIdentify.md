# imageIdentify

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-objects/providers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-objects/providers.ts)

**Surfaces:** functions export

**Usage**

```ts
function imageIdentify(
  image: RasterImage,
  classify: ImageProviders['classify']
): Promise<ImagePrediction[]>;
```

**See Also:** [`currentImage`](../c/currentImage.md) · [`imageCases`](../i-1/imageCases.md) · [`imageContents`](../i-1/imageContents.md) · [`imageSynthesize`](../i-3/imageSynthesize.md)
<!-- END GENERATED -->

Rank whole-image labels from a classifier.

## Details

Use nonempty labels and confidence scores between 0 and 1. Equal scores keep the order returned by the classifier.

## Examples

### Basic Examples

```ts
const labels = await imageIdentify([[0, 1]], async () => [
  { label: 'solid', score: 0.1 },
  { label: 'stripe', score: 0.9 },
]);
labels[0].label; // => 'stripe'
```
