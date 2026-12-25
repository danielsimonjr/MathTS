# imgaussfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/gaussian.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/gaussian.ts)

**Surfaces:** functions export

**Usage**

```ts
imgaussfilt(image: Image2D, sigma?: number | readonly [number, number], options?: ImgaussfiltOptions): Image2D
imgaussfilt(image: Image3D, sigma?: number | readonly [number, number], options?: ImgaussfiltOptions): Image3D
imgaussfilt(image: Image2D | Image3D, sigma: number | readonly [number, number] = 0.5, options: ImgaussfiltOptions = {}): Image2D | Image3D
```

**See Also:** [`gaussianFilter`](../g/gaussianFilter.md) · [`gaussianFilter1d`](../g/gaussianFilter1d.md) · [`imgaussfilt3`](imgaussfilt3.md)
<!-- END GENERATED -->

Separable Gaussian smoothing of a grayscale or color image (MATLAB `imgaussfilt`).

## Details

- `imgaussfilt(image, sigma, options?)` correlates a normalized Gaussian along each axis; the default `filterSize` is `2 * ceil(2 * sigma) + 1` per axis and the default padding is `'replicate'`, matching MATLAB.
- `sigma` is a positive number, or a per-axis array; `options.filterSize` is a positive odd integer or per-axis array, and `options.padding` is a fill number or a boundary mode name.
- Color images (`H x W x C`) filter channel by channel; the output keeps the input's shape.

## Examples

### Basic Examples

A unit impulse spreads into the normalized Gaussian kernel.

```ts
imgaussfilt(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  0.5
); // => [[0.01134373655849507,0.08381950580221058,0.01134373655849507],[0.08381950580221058,0.6193470305571771,0.08381950580221058],[0.01134373655849507,0.08381950580221058,0.01134373655849507]]
```

### Options

A numeric padding zero-fills instead of replicating; on this centered delta the two paddings agree.

```ts
imgaussfilt(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  0.5,
  { padding: 0 }
); // => [[0.01134373655849507,0.08381950580221058,0.01134373655849507],[0.08381950580221058,0.6193470305571771,0.08381950580221058],[0.01134373655849507,0.08381950580221058,0.01134373655849507]]
```

## See Also

[`imgaussfilt3`](imgaussfilt3.md) is the volume form, and [`gaussianFilter`](../g/gaussianFilter.md) is the SciPy surface with derivative orders.
