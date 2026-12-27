# imageCases

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-objects/providers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-objects/providers.ts)

**Surfaces:** functions export

**Usage**

```ts
function imageCases<T extends RasterImage>(
  image: T,
  label: string,
  detect: ImageProviders['detect']
): Promise<T[]>;
```

**See Also:** [`currentImage`](../c/currentImage.md) · [`imageContents`](imageContents.md) · [`imageIdentify`](../i-2/imageIdentify.md) · [`imageSynthesize`](../i-3/imageSynthesize.md)
<!-- END GENERATED -->

Crop detected regions matching a label.

## Details

The detector supplies half-open bounds in row and column order. Matching uses the exact label, and higher confidence regions come first.

## Examples

### Basic Examples

```ts
const patches = await imageCases([[0, 1]], 'light', async () => [
  { label: 'light', score: 0.9, bounds: [0, 1, 1, 2] },
]);
patches; // => [[[1]]]
```
