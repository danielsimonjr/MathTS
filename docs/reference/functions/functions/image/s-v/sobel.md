# sobel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
sobel(input: NDImage, options: SobelOptions = {}): NDImage
```

**See Also:** [`fibermetric`](../f/fibermetric.md) · [`maxhessiannorm`](../m/maxhessiannorm.md)
<!-- END GENERATED -->

Sobel derivative filter along one axis, or the gradient magnitude (`scipy.ndimage.sobel`, Mathcad `sobel`).

## Details

- `sobel(input, options?)` correlates `[-1, 0, 1]` along the differentiation axis and `[1, 2, 1]` along every orthogonal axis.
- `options.axis` is an integer (default `-1`, the last axis) or the string `'magnitude'`, which computes the Euclidean norm of the per-axis derivatives (Mathcad parity).
- Options: `mode` (default `'reflect'`) and `cval`; an empty input returns an empty array, and an out-of-bounds axis throws.

## Examples

### Basic Examples

The vertical derivative of two columns two apart.

```ts
sobel(
  [
    [0, 2, 0],
    [0, 2, 0],
  ],
  { mode: 'constant', cval: 0 }
); // => [[6,0,-6],[6,0,-6]]
```

### Options

The magnitude of the 3x3 delta.

```ts
sobel(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  { axis: 'magnitude' }
); // => [[1.4142135623730951,2,1.4142135623730951],[2,0,2],[1.4142135623730951,2,1.4142135623730951]]
```

## See Also

[`prewitt`](../n-q/prewitt.md) replaces the smoothing taps `[1, 2, 1]` with `[1, 1, 1]`, and [`gaussianGradientMagnitude`](../g/gaussianGradientMagnitude.md) smooths the gradient at a scale.
