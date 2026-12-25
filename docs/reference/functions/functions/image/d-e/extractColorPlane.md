# extractColorPlane

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
extractColorPlane(M: ColorPlanes, n: 1 | 2 | 3): number[][]
```

**See Also:** [`grayToRgb`](../g/grayToRgb.md) · [`horzflip`](../h/horzflip.md) · [`imageBinarize`](../i-1/imageBinarize.md) · [`imageScale`](../i-2/imageScale.md) · [`imageThreshold`](../i-3/imageThreshold.md) · [`imageTranslate`](../i-3/imageTranslate.md) · [`putregion`](../n-q/putregion.md) · [`rgbToGray`](../r/rgbToGray.md)
<!-- END GENERATED -->

Extracts one colour plane of a `H x W x 3` image (Mathcad `extractColorPlane`?).

## Details

- `extractColorPlane(M, n)` reads channel `n - 1` (1 = red, 2 = green, 3 = blue); the image must hold exactly three channels.

## Examples

### Basic Examples

```ts
extractColorPlane([[[10, 20, 30]]], 1); // => [[10]]
```

## See Also

[`subcolor`](../s-v/subcolor.md) writes a plane instead of reading it, and [`rgbToGray`](../r/rgbToGray.md) mixes the three.
