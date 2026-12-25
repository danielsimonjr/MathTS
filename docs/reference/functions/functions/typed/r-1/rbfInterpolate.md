# rbfInterpolate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rbfInterpolate(pointsInput: NativeMatrixInput<number[][]>, values: number[], xiInput: NativeMatrixInput<number[][]>, kernel: 'gaussian' | 'multiquadric' | 'thinplate' = 'gaussian', options?: RbfInterpolateOptions): number[]
```

**See Also:** [`bezierCurve`](../b-1/bezierCurve.md) · [`bspline`](../b-2/bspline.md) · [`cspline`](../c-4/cspline.md) · [`griddata`](../g/griddata.md) · [`interpolate`](../i-1/interpolate.md) · [`loess`](../l-3/loess.md) · [`pchip`](../p-1/pchip.md)
<!-- END GENERATED -->

Radial-basis-function interpolation at given query points.

## Details

- `points` — Sample coordinates, one row per sample.
- `values` — Sample values.
- `query` — Query coordinate rows.

## Examples

### Basic Examples

```ts
rbfInterpolate([[0], [1]], [5, 7], [[0.5]]); // => [6.832187922097392]
```

## See Also

[[`griddata`](../g/griddata.md)](../g/griddata.md) tessellates instead.
