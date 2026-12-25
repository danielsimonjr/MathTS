# gaussianGradientMagnitude

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/nd-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/nd-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussianGradientMagnitude(input: NDImage, sigma: number | readonly number[], options: GaussianDerivativeOptions = {}): NDImage
```

**See Also:** [`gaussianLaplace`](gaussianLaplace.md) · [`genericGradientMagnitude`](genericGradientMagnitude.md) · [`genericLaplace`](genericLaplace.md) · [`ndLaplace`](../n-q/ndLaplace.md) · [`prewitt`](../n-q/prewitt.md)
<!-- END GENERATED -->

Gradient magnitude from first-order Gaussian derivatives (`scipy.ndimage.gaussian_gradient_magnitude` parity).

## Details

- `gaussianGradientMagnitude(input, sigma, options?)` takes the axis-1 Gaussian derivative along each axis in `options.axes` and returns `sqrt(sum of squares)`.
- As in SciPy, `axes` selects only the derivative axes: the Gaussian smooths every axis. Options `mode` (default `'reflect'`), `cval`, `truncate`, and `radius` follow [`gaussianFilter`](gaussianFilter.md).
- The output is non-negative and has the input's shape.

## Examples

### Basic Examples

An edge between a dark and a bright half responds on the two rows crossing it.

```ts
gaussianGradientMagnitude(
  [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [1, 1, 1, 1],
  ],
  0.5,
  { mode: 'nearest' }
); // => [[0.002110920661898833,0.002110920661898833,0.002110920661898833,0.002110920661898833],[0.4279140085562649,0.4279140085562649,0.4279140085562649,0.4279140085562649],[0.4279140085562649,0.4279140085562649,0.4279140085562649,0.4279140085562649],[0.002110920661898833,0.002110920661898833,0.002110920661898833,0.002110920661898833]]
```

## See Also

[`gaussianLaplace`](gaussianLaplace.md) is the second-order version, and [`genericGradientMagnitude`](genericGradientMagnitude.md) takes any derivative callback.
