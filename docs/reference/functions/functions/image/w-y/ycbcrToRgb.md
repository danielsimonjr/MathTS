# ycbcrToRgb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/color-spaces.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/color-spaces.ts)

**Surfaces:** functions export

**Usage**

```ts
ycbcrToRgb(image: NDImage, options: YcbcrOptions = {}): NDImage
```

**See Also:** [`hlsToRgb`](../h/hlsToRgb.md) · [`hsvToRgb`](../h/hsvToRgb.md) · [`rgbToHls`](../r/rgbToHls.md) · [`rgbToHsv`](../r/rgbToHsv.md) · [`rgbToYcbcr`](../r/rgbToYcbcr.md) · [`rgbToYiq`](../r/rgbToYiq.md) · [`yiqToRgb`](yiqToRgb.md)
<!-- END GENERATED -->

YCbCr to RGB, the exact inverse of [`rgbToYcbcr`](../r/rgbToYcbcr.md) (Mathcad `ycbcr_to_rgb`).

## Details

- `ycbcrToRgb(image, options?)` reads `[y, cb, cr]` along the last axis of any-rank array and writes `[r, g, b]` unsaturated.
- `range: 'full'` (default) or `range: 'studio'` must be the range that produced the input, or the luma offset and chroma scales disagree.
- The output is not clipped, so out-of-gamut chroma can leave `[0, 1]`.

## Examples

### Basic Examples

```ts
ycbcrToRgb(rgbToYcbcr([0.2, 0.55, 0.9])); // => [0.2,0.55,0.9]
```

### Properties & Relations

The full-range white `[1, 0.5, 0.5]` returns to `[1, 1, 1]`.

```ts
ycbcrToRgb([1, 0.5, 0.5]); // => [1,1,1]
```

## See Also

[`rgbToYcbcr`](../r/rgbToYcbcr.md) is the forward map, and [`yiqToRgb`](yiqToRgb.md) is the NTSC inverse pair.
