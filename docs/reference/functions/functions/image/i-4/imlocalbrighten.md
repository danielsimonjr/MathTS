# imlocalbrighten

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/tone-dehaze.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/tone-dehaze.ts)

**Surfaces:** functions export

**Usage**

```ts
imlocalbrighten(image: Image2D, amount?: number, options?: ImlocalbrightenOptions): Image2D
imlocalbrighten(image: Image3D, amount?: number, options?: ImlocalbrightenOptions): Image3D
imlocalbrighten(image: Image2D | Image3D, amount: number = 1, options: ImlocalbrightenOptions = {}): Image2D | Image3D
```

**See Also:** [`imreducehaze`](imreducehaze.md) · [`localcontrast`](../k-l/localcontrast.md) · [`locallapfilt`](../k-l/locallapfilt.md) · [`localtonemap`](../k-l/localtonemap.md)
<!-- END GENERATED -->

Local low-light brightening of a grayscale or RGB image (MATLAB `imlocalbrighten`).

## Details

- `imlocalbrighten(image, amount?, options?)` lifts locally underexposed regions while holding well-lit regions and color ratios, using a luminance-based local mask.
- `amount` in `[0, 1]` (default `1`) scales the boost; `amount = 0` leaves the image unchanged.
- `options.alphaBlend` (default `false`) blends the brightened result back over the original with a luminance weight.
- Input and output stay in `[0, 1]`; negative or greater-than-1 `amount` throws.

## Examples

### Basic Examples

`amount = 0` is the identity (to float rounding).

```ts
imlocalbrighten([[0.2, 0.8]], 0); // => [[0.2,0.8]]
```

### Options

`alphaBlend` blends the boost over the original.

```ts
imlocalbrighten([[0.1, 0.9]], 1, { alphaBlend: true }); // => [[0.1,0.9096881960987065]]
```

## See Also

[`imreducehaze`](imreducehaze.md) removes haze instead of lifting shadows, and [`imadjust`](../i-1/imadjust.md) is the global range remap.
