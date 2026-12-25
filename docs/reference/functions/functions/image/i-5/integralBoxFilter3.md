# integralBoxFilter3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-core/integral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-core/integral.ts)

**Surfaces:** functions export

**Usage**

```ts
integralBoxFilter3(intVolume: Image3D, filterSize: number | readonly [number, number, number] = [3, 3, 3], options: IntegralBoxFilterOptions = {}): Image3D
```

**See Also:** [`integralBoxFilter`](integralBoxFilter.md) · [`integralImage`](integralImage.md) · [`integralImage3`](integralImage3.md)
<!-- END GENERATED -->

3-D box filter applied in O(1) per voxel over a precomputed 3-D integral volume (MATLAB `integralBoxFilter3`).

## Details

- `integralBoxFilter3(intVolume, filterSize?, options?)` reads the summed-area table of [`integralImage3`](integralImage3.md) and computes each box sum from eight corners by inclusion–exclusion.
- `filterSize` is a positive odd integer or a `[depth, height, width]` triple (default `[3, 3, 3]`); window sizes greater than the volume size throw.
- The output has valid-region size `(D - depth + 1) x (M - height + 1) x (N - width + 1)`.
- The default normalization divides by `depth * height * width`; `options.normalizationFactor` replaces it, so `{normalizationFactor: 1}` yields raw sums.

## Examples

### Basic Examples

```ts
integralBoxFilter3(
  integralImage3([
    [[1], [2]],
    [[3], [4]],
    [[5], [6]],
  ]),
  [3, 1, 1]
); // => [[[3],[4]]]
```

### Options

```ts
integralBoxFilter3(
  integralImage3([
    [[1], [2]],
    [[3], [4]],
    [[5], [6]],
  ]),
  [3, 1, 1],
  { normalizationFactor: 1 }
); // => [[[9],[12]]]
```

## See Also

[`integralImage3`](integralImage3.md) builds the table, [`integralImage`](integralImage.md) is the 2-D counterpart.
