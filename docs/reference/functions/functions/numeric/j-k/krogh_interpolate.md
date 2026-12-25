# krogh_interpolate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/pointwise-interpolants/node-interpolants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/pointwise-interpolants/node-interpolants.ts)

**Surfaces:** functions export

**Usage**

```ts
krogh_interpolate(xi: SplineVectorInput, yi: NodeValues, x: number | SplineVectorInput, der: number | readonly number[] | null = 0): number | number[] | number[][] | (number | number[] | number[][])[]
```

**See Also:** [`Thiele`](../t-w/Thiele.md) · [`Thielecoeff`](../t-w/Thielecoeff.md) · [`rationalint`](../r-1/rationalint.md)
<!-- END GENERATED -->

Polynomial interpolation in Krogh/Neville form (SciPy `KroghInterpolator`).

## Details

- `krogh_interpolate(xi, yi, x)` evaluates the degree-`n` polynomial through the points `(xi, yi)` at the query or queries, using the Neville scheme that also handles derivative orders.
- The nodes must be distinct; scalar `x` returns a number, an array an array.

## Examples

### Basic Examples

Interpolate the parabola through three nodes:

```ts
krogh_interpolate([0, 1, 2], [1, 2, 5], [0.5, 1.5]); // => [1.25, 3.25]
```

## See Also

[`barycentric_interpolate`](../b-1/barycentric_interpolate.md) is the numerically steadier form, and [`Thiele`](../t-w/Thiele.md) interpolates with continued fractions.
