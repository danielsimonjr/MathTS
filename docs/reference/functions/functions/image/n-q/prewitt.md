# prewitt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/nd-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/nd-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
prewitt(input: NDImage, options: PrewittOptions = {}): NDImage
```

**See Also:** [`gaussianGradientMagnitude`](../g/gaussianGradientMagnitude.md) · [`gaussianLaplace`](../g/gaussianLaplace.md) · [`genericGradientMagnitude`](../g/genericGradientMagnitude.md) · [`genericLaplace`](../g/genericLaplace.md) · [`ndLaplace`](ndLaplace.md)
<!-- END GENERATED -->

Prewitt filter along one axis, or the gradient magnitude (`scipy.ndimage.prewitt`, Mathcad `prewitt`).

## Details

- `prewitt(input, options?)` correlates `[-1, 0, 1]` along `axis` and the sum `[1, 1, 1]` along every orthogonal axis.
- `options.axis` is an integer (default `-1`) or `'magnitude'` for the root of the per-axis sum of squares.
- Options: `mode` (default `'reflect'`) and `cval`.

## Examples

### Basic Examples

```ts
prewitt(
  [
    [0, 2, 0],
    [0, 2, 0],
  ],
  { mode: 'constant', cval: 0 }
); // => [[4,0,-4],[4,0,-4]]
```

### Options

The magnitude over both axes of a delta.

```ts
prewitt(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  { axis: 'magnitude', mode: 'constant', cval: 0 }
); // => [[1.4142135623730951,1,1.4142135623730951],[1,0,1],[1.4142135623730951,1,1.4142135623730951]]
```

## See Also

[`sobel`](../s-v/sobel.md) smooths with `[1, 2, 1]` instead of `[1, 1, 1]`, and [`genericGradientMagnitude`](../g/genericGradientMagnitude.md) takes a callback.
