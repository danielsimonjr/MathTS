# imageMeasurements

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
imageMeasurements(image: RasterImage): ImageMeasurements
```

**See Also:** [`imageDistance`](../i-1/imageDistance.md)
<!-- END GENERATED -->

Summary measurements of an image (Wolfram `ImageMeasurements` analogue).

## Details

- `imageMeasurements(img)` returns one object with `width`, `height`, `channels`, `aspectRatio`, `total`, `mean`, `median`, `min`, `max`, `standardDeviation`, `skewness`, `kurtosis`, `entropy`, `energy`, and `intensityCentroid`.

## Examples

### Basic Examples

The measurement keys of a 2-pixel image.

```ts
Object.keys(imageMeasurements([[1, 0]])); // => ["width","height","channels","aspectRatio","total","mean","median","min","max","standardDeviation","skewness","kurtosis","entropy","energy","intensityCentroid"]
```

## See Also

[`imageDistance`](../i-1/imageDistance.md) compares two images instead.
