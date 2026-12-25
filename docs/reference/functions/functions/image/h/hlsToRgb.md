# hlsToRgb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/color-spaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/color-spaces.ts)

**Surfaces:** functions export

**Usage**

```ts
hlsToRgb(image: NDImage): NDImage
```

**See Also:** [`hsvToRgb`](hsvToRgb.md) · [`rgbToHls`](../r/rgbToHls.md) · [`rgbToHsv`](../r/rgbToHsv.md) · [`rgbToYcbcr`](../r/rgbToYcbcr.md) · [`rgbToYiq`](../r/rgbToYiq.md) · [`ycbcrToRgb`](../w-y/ycbcrToRgb.md) · [`yiqToRgb`](../w-y/yiqToRgb.md)
<!-- END GENERATED -->

HLS to RGB, the inverse of [`rgbToHls`](../r/rgbToHls.md) (Mathcad `hls_to_rgb`).

## Details

- `hlsToRgb(image)` reads `[h, l, s]` along the last axis of any-rank array, hue periodic in `[0, 1]`; `l` is the lightness midpoint.
- `s = 0` returns `l` on all three channels; a `NaN` input returns `NaN` on all three; the output is not clipped.
- The piecewise channel formula is the Python `colorsys`/Mathcad one.

## Examples

### Basic Examples

Pure red.

```ts
hlsToRgb([0, 0.5, 1]); // => [1,0,0]
```

### Properties & Relations

Zero saturation is a gray of lightness `l`.

```ts
hlsToRgb([0.3, 0.25, 0]); // => [0.25,0.25,0.25]
```

## See Also

[`rgbToHls`](../r/rgbToHls.md) is the inverse, and [`hsvToRgb`](hsvToRgb.md) is the HSV variant.
