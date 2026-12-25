# localcontrast

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/tone-dehaze.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/tone-dehaze.ts)

**Surfaces:** functions export

**Usage**

```ts
localcontrast(image: Image2D, edgeThreshold?: number, amount?: number): Image2D
localcontrast(image: Image3D, edgeThreshold?: number, amount?: number): Image3D
localcontrast(image: Image2D | Image3D, edgeThreshold: number = 0.3, amount: number = 0.5): Image2D | Image3D
```

**See Also:** [`imlocalbrighten`](../i-4/imlocalbrighten.md) · [`imreducehaze`](../i-4/imreducehaze.md) · [`locallapfilt`](locallapfilt.md) · [`localtonemap`](localtonemap.md)
<!-- END GENERATED -->

Edge-aware local contrast enhancement (MATLAB `localcontrast`).

## Details

- `localcontrast(image, edgeThreshold?, amount?)` separates each pixel's neighborhood into edges (contrast above `edgeThreshold`) and detail, then scales detail by `1 + amount` to boost or invert contrast locally.
- `edgeThreshold` (default `0.3`) is a positive amplitude; `amount` is a value in `[-1, 1]` (default `0.5`); `0` leaves the image unchanged.
- Works on 2-D grayscale and `H x W x 3` color, values in `[0, 1]`.

## Examples

### Basic Examples

`amount = 0` is the identity.

```ts
localcontrast([[0, 0.5, 1]], 0.3, 0); // => [[0,0.5,1]]
```

### Possible Issues

A small `edgeThreshold` treats most of the image as "edges" and leaves flat regions alone.

## See Also

[`locallapfilt`](locallapfilt.md) gives finer control over detail vs. edges with its `alpha`/`beta` knobs, and [`imsharpen`](../i-5/imsharpen.md) sharpens with an unsharp mask.
