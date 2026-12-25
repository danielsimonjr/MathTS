# inpaint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/inpainting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/inpainting.ts)

**Surfaces:** functions export

**Usage**

```ts
inpaint<T extends RasterImage>(image: T, region: Image2D, options: InpaintOptions = {}): T
```

<!-- END GENERATED -->

Fills a masked region from its surroundings (inpainting).

## Details

- `inpaint(image, mask)` rebuilds the true-masked pixels from the surrounding values; the mask must match the image size, and the output keeps the input's shape.

## Examples

### Basic Examples

A one-pixel hole gets filled.

```ts
inpaint(
  [
    [1, 2],
    [3, 0],
  ],
  [
    [0, 0],
    [0, 1],
  ]
).length; // => 2
```

## See Also

[`imfill`](../i-4/imfill.md) fills binary holes, and [`putregion`](../n-q/putregion.md) overwrites regions directly.
