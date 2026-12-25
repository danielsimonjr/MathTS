# conv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/power-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/power-series.ts)

**Surfaces:** functions export

**Usage**

```ts
conv(u: readonly number[] | Float64Array, v: readonly number[] | Float64Array, shape?: ConvShape): number[]
conv(u: VectorMatrix, v: RealVectorInput, shape?: ConvShape): OutputMatrix
conv(u: readonly number[] | Float64Array, v: VectorMatrix, shape?: ConvShape): OutputMatrix
conv(u: RealVectorInput, v: RealVectorInput, shape: ConvShape = 'full'): number[] | OutputMatrix
```

**See Also:** [`deconv`](../d-1/deconv.md) · [`polycompanion`](../p-2/polycompanion.md) · [`polydiv`](../p-2/polydiv.md) · [`polyint`](../p-2/polyint.md) · [`polyline`](../p-2/polyline.md) · [`polymulx`](../p-2/polymulx.md) · [`polypow`](../p-2/polypow.md) · [`polysub`](../p-3/polysub.md)
<!-- END GENERATED -->

MATLAB-style full convolution of two vectors.

## Details

- `u`, `v` — Input vectors; `'full'` is order-symmetric, and the MATLAB `'same'` shape keeps the first of `max(len(u) - len(v) + 1, 0)` entries.

## Examples

### Basic Examples

```ts
conv([1, 1], [1, 1]); // => [1, 2, 1]
```

## See Also

[[`deconv`](../d-1/deconv.md)](../d-1/deconv.md) is the deconvolution inverse.
