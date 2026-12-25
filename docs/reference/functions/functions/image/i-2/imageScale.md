# imageScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
imageScale(M: Image2D, min: number = 0, max: number = 255): number[][]
```

**See Also:** [`extractColorPlane`](../d-e/extractColorPlane.md) · [`grayToRgb`](../g/grayToRgb.md) · [`horzflip`](../h/horzflip.md) · [`imageBinarize`](../i-1/imageBinarize.md) · [`imageThreshold`](../i-3/imageThreshold.md) · [`imageTranslate`](../i-3/imageTranslate.md) · [`putregion`](../n-q/putregion.md) · [`rgbToGray`](../r/rgbToGray.md)
<!-- END GENERATED -->

Rescales gray levels linearly (Mathcad `scale`).

## Details

- `imageScale(M, min?, max?)` maps the smallest pixel to `min` and the largest to `max` (defaults `0` and `255`); a constant image becomes `min`.
- The image must be finite.

## Examples

### Basic Examples

```ts
imageScale([[1, 2, 3]]); // => [[0,127.5,255]]
```

## See Also

[`imageAdjust`](../i-1/imageAdjust.md) is the Wolfram rescale, and [`imadjust`](../i-1/imadjust.md) the MATLAB surface.
