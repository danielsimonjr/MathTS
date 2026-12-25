# integralBoxFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-core/integral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-core/integral.ts)

**Surfaces:** functions export

**Usage**

```ts
integralBoxFilter(intImage: Image2D, filterSize: number | readonly [number, number] = [3, 3], options: IntegralBoxFilterOptions = {}): Image2D
```

**See Also:** [`integralBoxFilter3`](integralBoxFilter3.md) · [`integralImage`](integralImage.md) · [`integralImage3`](integralImage3.md)
<!-- END GENERATED -->

2-D box filter applied in O(1) per pixel over a precomputed integral image (MATLAB `integralBoxFilter`).

## Details

- `integralBoxFilter(intImage, filterSize?, options?)` re-reads the summed-area table [`integralImage`](integralImage.md) built and computes each box sum from four corners, instead of walking the window.
- `filterSize` is a positive odd integer or a `[height, width]` pair (default `[3, 3]`); window sizes in each axis greater than the image size throw.
- The output has size `(M - height + 1) x (N - width + 1)`: only the fully contained windows are written.
- The window mean is produced by dividing by `height * width`; `options.normalizationFactor` replaces that factor with an explicit scale, so `{normalizationFactor: 1}` yields the raw window sums.

## Examples

### Basic Examples

```ts
integralBoxFilter(
  integralImage([
    [1, 2],
    [3, 4],
    [5, 6],
  ]),
  [3, 1]
); // => [[3,4]]
```

### Options

Pass `normalizationFactor: 1` to read the unnormalized window sums.

```ts
integralBoxFilter(
  integralImage([
    [1, 2],
    [3, 4],
    [5, 6],
  ]),
  [3, 1],
  { normalizationFactor: 1 }
); // => [[9,12]]
```

### Properties & Relations

Over a constant image the mean filter reproduces that constant, whatever the window size.

```ts
integralBoxFilter(
  integralImage([
    [5, 5],
    [5, 5],
    [5, 5],
  ]),
  [3, 1]
); // => [[5,5]]
```

## See Also

[`integralImage`](integralImage.md) builds the table this filter reads, and [`integralBoxFilter3`](integralBoxFilter3.md) is the volume version.
