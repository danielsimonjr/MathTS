# rgbToHls

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/color-spaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/color-spaces.ts)

**Surfaces:** functions export

**Usage**

```ts
rgbToHls(image: NDImage): NDImage
```

**See Also:** [`hlsToRgb`](../h/hlsToRgb.md) · [`hsvToRgb`](../h/hsvToRgb.md) · [`rgbToHsv`](rgbToHsv.md) · [`rgbToYcbcr`](rgbToYcbcr.md) · [`rgbToYiq`](rgbToYiq.md) · [`ycbcrToRgb`](../w-y/ycbcrToRgb.md) · [`yiqToRgb`](../w-y/yiqToRgb.md)
<!-- END GENERATED -->

RGB to HLS with hue in `[0, 1)` and component order `[h, l, s]` (Mathcad `rgb_to_hls`).

## Details

- `rgbToHls(image)` reads `[r, g, b]` in `[0, 1]` along the last axis of any-rank array and writes `[h, l, s]`, with `l = (max + min) / 2`.
- A gray pixel returns hue 0 and saturation 0 at lightness `sum / 2`; saturation is `d / sum` below lightness 0.5 and `d / (2 - sum)` above.
- Pure red is `[0, 0.5, 1]`, matching the Python `colorsys` convention.

## Examples

### Basic Examples

```ts
rgbToHls([1, 0, 0]); // => [0,0.5,1]
```

### Properties & Relations

The round trip back is exact.

```ts
hlsToRgb(rgbToHls([0.2, 0.55, 0.9])); // => [0.2,0.5500000000000001,0.9]
```

## See Also

[`hlsToRgb`](../h/hlsToRgb.md) is the inverse, and [`rgbToHsv`](rgbToHsv.md) uses the value parametrization.
