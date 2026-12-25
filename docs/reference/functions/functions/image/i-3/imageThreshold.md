# imageThreshold

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
imageThreshold(M: Image2D, t: number, options: ImageThresholdOptions = {}): number[][]
```

**See Also:** [`extractColorPlane`](../d-e/extractColorPlane.md) · [`grayToRgb`](../g/grayToRgb.md) · [`horzflip`](../h/horzflip.md) · [`imageBinarize`](../i-1/imageBinarize.md) · [`imageScale`](../i-2/imageScale.md) · [`imageTranslate`](imageTranslate.md) · [`putregion`](../n-q/putregion.md) · [`rgbToGray`](../r/rgbToGray.md)
<!-- END GENERATED -->

Limits an image at a threshold (Mathcad `threshold`).

## Details

- `imageThreshold(M, t, options?)` with positive `t` raises pixels below `t` to `t`; with negative `t` it lowers pixels above `-t` to `-t`. `options.replacement` (default: the threshold) rewrites the limited pixels instead.

## Examples

### Basic Examples

```ts
imageThreshold([[1, 5, 9]], 4); // => [[4,5,9]]
```

A negative threshold limits from above.

```ts
imageThreshold([[1, 5, 9]], -4); // => [[1,4,4]]
```

## See Also

[`imageBinarize`](../i-1/imageBinarize.md) splits into two values, and [`imadjust`](../i-1/imadjust.md) remaps a full range.
