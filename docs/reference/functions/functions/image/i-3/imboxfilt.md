# imboxfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/box-uniform.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/box-uniform.ts)

**Surfaces:** functions export

**Usage**

```ts
imboxfilt(image: Image2D, filterSize?: number | readonly [number, number], options?: ImboxfiltOptions): Image2D
imboxfilt(image: Image3D, filterSize?: number | readonly [number, number], options?: ImboxfiltOptions): Image3D
imboxfilt(image: Image2D | Image3D, filterSize: number | readonly [number, number] = 3, options: ImboxfiltOptions = {}): Image2D | Image3D
```

**See Also:** [`imboxfilt3`](imboxfilt3.md) · [`uniformFilter`](../s-v/uniformFilter.md)
<!-- END GENERATED -->

Fast 2-D box filter via separable running sums (MATLAB `imboxfilt`).

## Details

- `imboxfilt(image, filterSize?, options?)` averages each `filterSize` window with O(1) work per pixel, cost independent of window size.
- `filterSize` is a positive odd integer or `[height, width]` pair (default `3`); the default padding is `'replicate'` and the default normalization divides by the window area.
- `options.padding` is a fill number or a boundary mode name; `options.normalizationFactor` replaces the implicit `1 / (fh * fw)`.
- Grayscale and `H x W x C` color images both work; the output keeps the input's shape.

## Examples

### Basic Examples

On a 3x3 frame with replicate padding a centre delta spreads with equal weights.

```ts
imboxfilt(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  3
); // => [[0.1111111111111111,0.1111111111111111,0.1111111111111111],[0.1111111111111111,0.1111111111111111,0.1111111111111111],[0.1111111111111111,0.1111111111111111,0.1111111111111111]]
```

Hmm — the delta is center, not corner. Fix sentence.

### Options

```ts
imboxfilt(
  [
    [0, 0],
    [0, 4],
  ],
  1,
  { normalizationFactor: 1 }
); // => [[0,0],[0,4]]
```

## See Also

[`imboxfilt3`](imboxfilt3.md) is the volume form, and [`uniformFilter`](../s-v/uniformFilter.md) is the SciPy surface with per-axis sizes and `origin`.
