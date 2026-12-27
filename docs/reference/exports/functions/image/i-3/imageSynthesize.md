# imageSynthesize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-objects/providers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-objects/providers.ts)

**Surfaces:** functions export

**Usage**

```ts
function imageSynthesize(
  prompt: string,
  generate: ImageProviders['generate']
): Promise<RasterImage>;
```

**See Also:** [`currentImage`](../c/currentImage.md) · [`imageCases`](../i-1/imageCases.md) · [`imageContents`](../i-1/imageContents.md) · [`imageIdentify`](../i-2/imageIdentify.md)
<!-- END GENERATED -->

Request an image from a generator supplied by the caller.

## Details

The prompt must contain a non-whitespace character. The result must have normalized grayscale, RGB or RGBA pixels. This example uses a local generator.

## Examples

### Basic Examples

```ts
const frame = await imageSynthesize('white', async (prompt) => [[prompt === 'white' ? 1 : 0]]);
frame; // => [[1]]
```
