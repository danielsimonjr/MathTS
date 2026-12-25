# rgbToYcbcr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/color-spaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/color-spaces.ts)

**Surfaces:** functions export

**Usage**

```ts
rgbToYcbcr(image: NDImage, options: YcbcrOptions = {}): NDImage
```

**See Also:** [`hlsToRgb`](../h/hlsToRgb.md) · [`hsvToRgb`](../h/hsvToRgb.md) · [`rgbToHls`](rgbToHls.md) · [`rgbToHsv`](rgbToHsv.md) · [`rgbToYiq`](rgbToYiq.md) · [`ycbcrToRgb`](../w-y/ycbcrToRgb.md) · [`yiqToRgb`](../w-y/yiqToRgb.md)
<!-- END GENERATED -->

RGB to YCbCr with the BT.601 luma weights (Mathcad `rgb_to_ycbcr`).

## Details

- `rgbToYcbcr(image, options?)` reads `[r, g, b]` in `[0, 1]` along the last axis of any-rank array and writes `[y, cb, cr]` with the weights `0.299/0.587/0.114`.
- `range: 'full'` (default, JPEG) puts `Y` in `[0, 1]` and chroma centred at `0.5`; `range: 'studio'` (ITU-R BT.601 digital, MATLAB `rgb2ycbcr`) uses `Y` in `[16, 235]/255` and chroma in `[16, 240]/255`.
- White maps to `[1, 0.5, 0.5]` in the full range.

## Examples

### Basic Examples

```ts
rgbToYcbcr([1, 1, 1]); // => [0.9999999999999999,0.5000000000000001,0.5000000000000001]
```

### Options

The studio range moves white to the BT.601 digital levels.

```ts
rgbToYcbcr([1, 0, 0], { range: 'studio' }); // => [0.3195333333333333,0.3537378834152171,0.9411764705882353]
```

## See Also

[`ycbcrToRgb`](../w-y/ycbcrToRgb.md) is the exact inverse, and [`rgbToYiq`](rgbToYiq.md) is the NTSC alternative.
