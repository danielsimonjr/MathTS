# imboxfilt3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/box-uniform.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/box-uniform.ts)

**Surfaces:** functions export

**Usage**

```ts
imboxfilt3(volume: Image3D, filterSize: number | readonly [number, number, number] = 3, options: ImboxfiltOptions = {}): Image3D
```

**See Also:** [`imboxfilt`](imboxfilt.md) · [`uniformFilter`](../s-v/uniformFilter.md)
<!-- END GENERATED -->

Fast 3-D box filter via separable running sums (MATLAB `imboxfilt3`).

## Details

- `imboxfilt3(volume, filterSize?, options?)` averages each box window with O(1) work per voxel, cost independent of window size.
- `filterSize` is a positive odd integer or a `[depth, height, width]` triple (default `3`); padding defaults to `'replicate'` and normalization divides by the window volume.
- `options.padding` is a fill number or boundary mode name; `options.normalizationFactor` replaces the implicit `1 / (fd * fh * fw)`.

## Examples

### Basic Examples

A 3-deep box over a delta in the middle slice averages along depth only.

```ts
imboxfilt3(
  [
    [
      [0, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [0, 8],
    ],
    [
      [0, 0],
      [0, 0],
    ],
  ],
  [3, 1, 1]
); // => [[[0,0],[0,2.6666666666666665]],[[0,0],[0,2.6666666666666665]],[[0,0],[0,2.6666666666666665]]]
```

### Options

Raw sums with `normalizationFactor` 1.

```ts
imboxfilt3(
  [
    [
      [0, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [0, 8],
    ],
    [
      [0, 0],
      [0, 0],
    ],
  ],
  [3, 1, 1],
  { normalizationFactor: 1 }
); // => [[[0,0],[0,8]],[[0,0],[0,8]],[[0,0],[0,8]]]
```

## See Also

[`imboxfilt`](imboxfilt.md) is the 2-D form, and [`integralBoxFilter3`](../i-5/integralBoxFilter3.md) is the O(1) alternative over a precomputed table.
