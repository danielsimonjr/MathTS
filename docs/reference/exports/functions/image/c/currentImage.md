# currentImage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-objects/providers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-objects/providers.ts)

**Surfaces:** functions export

**Usage**

```ts
function currentImage(capture: ImageProviders['capture']): Promise<RasterImage>;
```

**See Also:** [`imageCases`](../i-1/imageCases.md) · [`imageContents`](../i-1/imageContents.md) · [`imageIdentify`](../i-2/imageIdentify.md) · [`imageSynthesize`](../i-3/imageSynthesize.md)
<!-- END GENERATED -->

Read one camera frame through an application callback.

## Details

The application manages permission and device lifetime. The callback returns a normalized grayscale, RGB or RGBA image. A fixed sample stands in for a camera in this example.

## Examples

### Basic Examples

```ts
const frame = await currentImage(async () => [[0, 1]]);
frame; // => [[0, 1]]
```
