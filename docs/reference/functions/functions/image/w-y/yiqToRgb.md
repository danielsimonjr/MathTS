# yiqToRgb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/color-spaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/color-spaces.ts)

**Surfaces:** functions export

**Usage**

```ts
yiqToRgb(image: NDImage): NDImage
```

**See Also:** [`hlsToRgb`](../h/hlsToRgb.md) · [`hsvToRgb`](../h/hsvToRgb.md) · [`rgbToHls`](../r/rgbToHls.md) · [`rgbToHsv`](../r/rgbToHsv.md) · [`rgbToYcbcr`](../r/rgbToYcbcr.md) · [`rgbToYiq`](../r/rgbToYiq.md) · [`ycbcrToRgb`](ycbcrToRgb.md)
<!-- END GENERATED -->

YIQ to RGB, the matrix inverse of [`rgbToYiq`](../r/rgbToYiq.md) (Mathcad `yiq_to_rgb`).

## Details

- `yiqToRgb(image)` reads `[y, i, q]` along the last axis of any-rank array and writes `[r, g, b]` unsaturated, via the exact cofactor inverse of the NTSC matrix.
- The output is not clipped; out-of-gamut I/Q can leave `[0, 1]`.

## Examples

### Basic Examples

```ts
yiqToRgb(rgbToYiq([0.2, 0.55, 0.9])); // => [0.20000000000000012,0.55,0.9]
```

### Properties & Relations

The luma row of the RGB-to-YIQ matrix is `[0.299, 0.587, 0.114]`, so a gray pixel keeps `y = r` and I/Q of 0.

## See Also

[`rgbToYiq`](../r/rgbToYiq.md) is the forward map, and [`ycbcrToRgb`](ycbcrToRgb.md) is the BT.601 inverse pair.
