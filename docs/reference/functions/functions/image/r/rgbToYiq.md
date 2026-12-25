# rgbToYiq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/color-spaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/color-spaces.ts)

**Surfaces:** functions export

**Usage**

```ts
rgbToYiq(image: NDImage): NDImage
```

**See Also:** [`hlsToRgb`](../h/hlsToRgb.md) · [`hsvToRgb`](../h/hsvToRgb.md) · [`rgbToHls`](rgbToHls.md) · [`rgbToHsv`](rgbToHsv.md) · [`rgbToYcbcr`](rgbToYcbcr.md) · [`ycbcrToRgb`](../w-y/ycbcrToRgb.md) · [`yiqToRgb`](../w-y/yiqToRgb.md)
<!-- END GENERATED -->

RGB to YIQ (NTSC) with the BT.601 luma row and the standard I/Q rows (Mathcad `rgb_to_yiq`).

## Details

- `rgbToYiq(image)` reads `[r, g, b]` in `[0, 1]` along the last axis of any-rank array and writes `[y, i, q]`.
- The matrix is `[[0.299, 0.587, 0.114], [0.59590059, -0.27455667, -0.32134392], [0.21153661, -0.52273617, 0.31119955]]` — the Mathcad/NTSC convention.
- The luma row equals the BT.601 luma used by [`rgbToYcbcr`](rgbToYcbcr.md); I and Q are the orange-cyan and purple-green axes.

## Examples

### Basic Examples

```ts
rgbToYiq([1, 0, 0]); // => [0.299,0.59590059,0.21153661]
```

### Properties & Relations

[`yiqToRgb`](../w-y/yiqToRgb.md) is its matrix inverse, so the round trip is exact to float rounding.

## See Also

[`yiqToRgb`](../w-y/yiqToRgb.md) is the inverse, and [`rgbToYcbcr`](rgbToYcbcr.md) shares the luma row.
