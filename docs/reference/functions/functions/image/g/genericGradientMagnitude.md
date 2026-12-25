# genericGradientMagnitude

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/nd-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/nd-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
genericGradientMagnitude(input: NDImage, derivative: AxisDerivative, options: NdDerivativeOptions = {}): NDImage
```

**See Also:** [`gaussianGradientMagnitude`](gaussianGradientMagnitude.md) · [`gaussianLaplace`](gaussianLaplace.md) · [`genericLaplace`](genericLaplace.md) · [`ndLaplace`](../n-q/ndLaplace.md) · [`prewitt`](../n-q/prewitt.md)
<!-- END GENERATED -->

Gradient magnitude from a caller-supplied derivative (`scipy.ndimage.generic_gradient_magnitude` parity).

## Details

- `genericGradientMagnitude(input, derivative, options?)` calls `derivative(input, axis, {mode, cval})` per axis in `options.axes` (default all), squares and sums, and takes the root.
- With [`sobel`](../s-v/sobel.md) as the callback this reproduces `sobel(..., {axis: 'magnitude'})`; any callback returning an array of the input's shape works, and a non-function throws.

## Examples

### Basic Examples

Sobel as the derivative callback gives the Sobel magnitude.

```ts
genericGradientMagnitude(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  function (im, axis, o) {
    return sobel(im, { axis: axis, mode: o.mode, cval: o.cval });
  },
  { mode: 'constant', cval: 0 }
); // => [[1.4142135623730951,2,1.4142135623730951],[2,0,2],[1.4142135623730951,2,1.4142135623730951]]
```

## See Also

[`genericLaplace`](genericLaplace.md) is the second-order counterpart, and [`sobel`](../s-v/sobel.md) has a built-in `'magnitude'` mode.
