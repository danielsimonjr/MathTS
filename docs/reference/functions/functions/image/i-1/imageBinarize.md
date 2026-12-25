# imageBinarize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
imageBinarize(M: Image2D, low?: number, high?: number, inValue: number = 1, outValue: number = 0): number[][]
```

**See Also:** [`extractColorPlane`](../d-e/extractColorPlane.md) · [`grayToRgb`](../g/grayToRgb.md) · [`horzflip`](../h/horzflip.md) · [`imageScale`](../i-2/imageScale.md) · [`imageThreshold`](../i-3/imageThreshold.md) · [`imageTranslate`](../i-3/imageTranslate.md) · [`putregion`](../n-q/putregion.md) · [`rgbToGray`](../r/rgbToGray.md)
<!-- END GENERATED -->

Binarizes with in-range output values (Mathcad `binarize`).

## Details

- `imageBinarize(M, low, high, inValue?, outValue?)` writes `inValue` for pixels in `[low, high]` and `outValue` elsewhere; with only `low`, the outputs are 1 and 0; with neither, the default Mathcad threshold splits the range.
- `high >= low`, no `NaN`, and the output keeps the size.

## Examples

### Basic Examples

```ts
imageBinarize([[0, 5, 9]], 3, 7, 255, 10); // => [[10,255,10]]
```

## See Also

[`binarize`](../b-1/binarize.md) is the Wolfram surface, and [`imageThreshold`](../i-3/imageThreshold.md) clamps instead of splitting.
