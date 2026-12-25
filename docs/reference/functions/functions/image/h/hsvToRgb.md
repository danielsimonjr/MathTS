# hsvToRgb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/color-spaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/color-spaces.ts)

**Surfaces:** functions export

**Usage**

```ts
hsvToRgb(image: NDImage): NDImage
```

**See Also:** [`hlsToRgb`](hlsToRgb.md) · [`rgbToHls`](../r/rgbToHls.md) · [`rgbToHsv`](../r/rgbToHsv.md) · [`rgbToYcbcr`](../r/rgbToYcbcr.md) · [`rgbToYiq`](../r/rgbToYiq.md) · [`ycbcrToRgb`](../w-y/ycbcrToRgb.md) · [`yiqToRgb`](../w-y/yiqToRgb.md)
<!-- END GENERATED -->

HSV to RGB, the inverse of [`rgbToHsv`](../r/rgbToHsv.md) (Mathcad `hsv_to_rgb`).

## Details

- `hsvToRgb(image)` reads `[h, s, v]` along the last axis of any-rank array, with hue periodic in `[0, 1]` and all components in `[0, 1]`.
- A gray pixel (`s = 0`) returns `v` on all three channels; a `NaN` component returns `NaN` on all three.
- The sector index `floor(6 h)` picks the six hue sextants; the function is the Python `colorsys`/Mathcad formula, with output NOT clipped to `[0, 1]`.

## Examples

### Basic Examples

```ts
hsvToRgb([1 / 3, 1, 1]); // => [0,1,0]
```

### Properties & Relations

Saturation 0 returns the value on every channel.

```ts
hsvToRgb([0.7, 0, 0.5]); // => [0.5,0.5,0.5]
```

## See Also

[`rgbToHsv`](../r/rgbToHsv.md) is the inverse, and [`hlsToRgb`](hlsToRgb.md) is the HLS variant.
