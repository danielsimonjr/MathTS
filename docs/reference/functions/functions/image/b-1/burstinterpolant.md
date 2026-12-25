# burstinterpolant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/noise-burst.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/noise-burst.ts)

**Surfaces:** functions export

**Usage**

```ts
burstinterpolant(images: readonly Image2D[], transforms?: readonly BurstTransform[], scale: number = 2, options: BurstinterpolantOptions = {}): Image2D
```

**See Also:** [`addnoise`](../a/addnoise.md) · [`imnoise`](../i-4/imnoise.md)
<!-- END GENERATED -->

Multi-frame burst super-resolution: aligns frames and splats them onto a higher-resolution grid (MATLAB `burstinterpolant`).

## Details

- `burstinterpolant(images, transforms?, scale?, options?)` shifts each 2-D frame by its `dx`/`dy` (or full 2x3 `matrix`) in sub-pixel steps, splats sampled values onto an upsampled Gaussian kernel grid, and normalizes by accumulated weights.
- `transforms` is optional (identity alignment when omitted); `scale` (default `2`) is the upsample factor and must be positive; frames must share one shape.
- Options: `kernelRadius` (default `1.5 * scale`), `sigma` (default `0.5`), `robustness` (`> 0`, default `0.15`).
- The output is a single 2-D image of size `scale * rows x scale * cols`.

## Examples

### Basic Examples

Two identical frames with the default scale produce an image twice as large.

```ts
burstinterpolant(
  [
    [
      [0, 1],
      [0, 1],
    ],
    [
      [0, 1],
      [0, 1],
    ],
  ],
  undefined,
  2
).length; // => 4
```

## See Also

[`imresize`](../i-5/imresize.md) interpolates one frame without alignment, and [`imageAlign`](../i-1/imageAlign.md) registers two images.
