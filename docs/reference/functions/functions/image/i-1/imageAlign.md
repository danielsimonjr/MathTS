# imageAlign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-features/feature-match.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-features/feature-match.ts)

**Surfaces:** functions export

**Usage**

```ts
imageAlign<T extends RasterImage>(reference: RasterImage, image: T, options: ImageAlignOptions = {}): T
```

**See Also:** [`imageCorrespondingPoints`](imageCorrespondingPoints.md) · [`imageStitch`](../i-2/imageStitch.md)
<!-- END GENERATED -->

Registers one image onto a reference (Wolfram `ImageAlign`).

## Details

- `imageAlign(reference, image, options?)` matches corresponding points (default model `'similarity'`), fits the transform, and warps `image` onto the reference size with `options.resampling` (default `'bilinear'`) and background `options.background` (default `0`).
- Images without enough common detail throw a `RangeError`.

## Examples

### Possible Issues

The registration needs at least the minimum pairs of the chosen transformation model, so tiny identical copies can error out before fitting.

## See Also

[`imageCorrespondingPoints`](imageCorrespondingPoints.md) reports the match quality, and [`imageStitch`](../i-2/imageStitch.md) aligns a whole list.
