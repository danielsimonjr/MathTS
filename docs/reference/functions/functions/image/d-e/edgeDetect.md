# edgeDetect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-wolfram/wolfram-image.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-wolfram/wolfram-image.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeDetect(image: Image2D, radius: number = 1, edgeThreshold?: number, options: EdgeDetectOptions = {}): Image2D
```

**See Also:** [`alphaChannel`](../a/alphaChannel.md) · [`binarize`](../b-1/binarize.md) · [`imageAdjust`](../i-1/imageAdjust.md) · [`imagePeriodogram`](../i-2/imagePeriodogram.md) · [`imageRotate`](../i-2/imageRotate.md) · [`threshold`](../s-v/threshold.md)
<!-- END GENERATED -->

Edge detection with named algorithms (Wolfram `EdgeDetect`).

## Details

- `edgeDetect(image, radius?, edgeThreshold?, options?)` smooths at `radius` (default 1), runs the detector named in `options.method` — `'canny'` (default), `'sobel'`, `'prewitt'`, `'roberts'`, `'marrHildreth'` — and applies the optional magnitude `edgeThreshold`.
- The output is a 2-D magnitude image; a `NaN` input propagates.

## Examples

### Basic Examples

A step edge lights the two boundary rows (sobel at a small radius and low threshold).

```ts
edgeDetect(
  [
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 1],
    [1, 1, 1],
  ],
  0.5,
  0.05,
  { method: 'sobel' }
); // => [[0,0,0],[1,1,1],[1,1,1],[0,0,0]]
```

## See Also

[`canny`](../c/canny.md) exposes the thresholds of the Canny chain, and [`sobel`](../s-v/sobel.md) gives the raw gradient.
