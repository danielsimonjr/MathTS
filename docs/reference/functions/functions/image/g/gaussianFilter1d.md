# gaussianFilter1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/gaussian.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/gaussian.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussianFilter1d(input: NDImage, sigma: number, options: GaussianFilter1dOptions = {}): NDImage
```

**See Also:** [`gaussianFilter`](gaussianFilter.md) · [`imgaussfilt`](../i-4/imgaussfilt.md) · [`imgaussfilt3`](../i-4/imgaussfilt3.md)
<!-- END GENERATED -->

1-D Gaussian (or Gaussian-derivative) filter along one axis (`scipy.ndimage.gaussian_filter1d` parity).

## Details

- `gaussianFilter1d(input, sigma, options?)` correlates the normalized Gaussian kernel along `axis` (default `-1`, the last axis).
- `options.order` (default `0`) selects the `order`-th Gaussian derivative kernel: order 1 is an edge detector, order 2 a ridge detector.
- Options: `mode` (default `'reflect'`), `cval`, `truncate` in sigmas (default `4.0`), or an explicit integer `radius`.
- The kernel is exact `scipy` parity: the weights are `scipy.ndimage._gaussian_kernel1d(sigma, order, radius)` reversed for correlation.

## Examples

### Basic Examples

```ts
gaussianFilter1d(
  [
    [1, 2, 3],
    [4, 5, 6],
  ],
  0.5
); // => [[1.1072423672218035,2,2.8927576327781956],[4.1072423672218035,5,5.892757632778195]]
```

### Options

The first derivative is antisymmetric and returns 0 at a flat plateau's centre.

```ts
gaussianFilter1d(
  [
    [0, 1, 0],
    [0, 1, 0],
  ],
  0.5,
  { order: 1, mode: 'constant', cval: 0 }
); // => [[0.42580308789436605,0,-0.42580308789436605],[0.42580308789436605,0,-0.42580308789436605]]
```

## See Also

[`gaussianFilter`](gaussianFilter.md) filters all axes at once, and [`uniformFilter`](../s-v/uniformFilter.md) is the equal-weight alternative.
