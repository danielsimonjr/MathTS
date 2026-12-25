# ndLaplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/nd-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/nd-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
ndLaplace(input: NDImage, options: NdDerivativeOptions = {}): NDImage
```

**See Also:** [`gaussianGradientMagnitude`](../g/gaussianGradientMagnitude.md) · [`gaussianLaplace`](../g/gaussianLaplace.md) · [`genericGradientMagnitude`](../g/genericGradientMagnitude.md) · [`genericLaplace`](../g/genericLaplace.md) · [`prewitt`](prewitt.md)
<!-- END GENERATED -->

N-D Laplacian from the second difference `[1, -2, 1]` (`scipy.ndimage.laplace` parity; the name `laplace` is the symbolic transform).

## Details

- `ndLaplace(input, options?)` sums the second difference along every axis in `options.axes` (default all), so a constant region reads 0.
- Options: `mode` (default `'reflect'`), `cval`, and `axes`; with an empty `axes` array the input is returned unchanged.

## Examples

### Basic Examples

```ts
ndLaplace([1, 4, 9, 16]); // => [3,2,2,-7]
```

## See Also

[`gaussianLaplace`](../g/gaussianLaplace.md) smooths before differentiating, and [`genericLaplace`](../g/genericLaplace.md) takes any second-derivative callback.
