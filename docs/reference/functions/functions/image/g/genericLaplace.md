# genericLaplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/nd-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/nd-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
genericLaplace(input: NDImage, derivative2: AxisDerivative, options: NdDerivativeOptions = {}): NDImage
```

**See Also:** [`gaussianGradientMagnitude`](gaussianGradientMagnitude.md) · [`gaussianLaplace`](gaussianLaplace.md) · [`genericGradientMagnitude`](genericGradientMagnitude.md) · [`ndLaplace`](../n-q/ndLaplace.md) · [`prewitt`](../n-q/prewitt.md)
<!-- END GENERATED -->

Laplacian from a caller-supplied second derivative (`scipy.ndimage.generic_laplace` parity).

## Details

- `genericLaplace(input, derivative2, options?)` calls `derivative2(input, axis, {mode, cval})` once per axis in `options.axes` (default all), sums the results, and keeps the input's shape.
- The callback must return an array of the input's shape; a non-function throws.
- With an empty `axes` array the input is returned unchanged.

## Examples

### Basic Examples

A second-difference callback reproduces [`ndLaplace`](../n-q/ndLaplace.md).

```ts
genericLaplace([1, 4, 9, 16], function (im, axis, o) {
  return correlate1d(im, [1, -2, 1], { axis: axis, mode: o.mode, cval: o.cval });
}); // => [3,2,2,-7]
```

## See Also

[`genericGradientMagnitude`](genericGradientMagnitude.md) is the first-order counterpart, and [`ndLaplace`](../n-q/ndLaplace.md) fixes the kernel.
