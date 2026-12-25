# rgbToHsv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/color-spaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/color-spaces.ts)

**Surfaces:** functions export

**Usage**

```ts
rgbToHsv(image: NDImage): NDImage
```

**See Also:** [`hlsToRgb`](../h/hlsToRgb.md) · [`hsvToRgb`](../h/hsvToRgb.md) · [`rgbToHls`](rgbToHls.md) · [`rgbToYcbcr`](rgbToYcbcr.md) · [`rgbToYiq`](rgbToYiq.md) · [`ycbcrToRgb`](../w-y/ycbcrToRgb.md) · [`yiqToRgb`](../w-y/yiqToRgb.md)
<!-- END GENERATED -->

RGB to HSV with hue in `[0, 1)` and component order `[h, s, v]` (Mathcad `rgb_to_hsv`).

## Details

- `rgbToHsv(image)` reads `[r, g, b]` in `[0, 1]` along the last axis of any-rank array and writes `[h, s, v]`.
- A gray pixel (`r = g = b`) has hue `0` and saturation `0`; otherwise `s = d / v` with `d` the channel spread.
- The hue is the Python `colorsys` convention (not degrees); full red, yellow and green sit at `0`, `1/6`, `1/3`.

## Examples

### Basic Examples

```ts
rgbToHsv([0, 1, 0]); // => [0.3333333333333333,1,1]
```

### Properties & Relations

Gray pixels collapse to hue and saturation 0.

```ts
rgbToHsv([0.5, 0.5, 0.5]); // => [0,0,0.5]
```

## See Also

[`hsvToRgb`](../h/hsvToRgb.md) is the inverse, and [`rgbToHls`](rgbToHls.md) uses the lightness parametrization.
