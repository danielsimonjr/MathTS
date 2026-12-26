# rationalint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/pointwise-interpolants/node-interpolants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/pointwise-interpolants/node-interpolants.ts)

**Surfaces:** functions export

**Usage**

```ts
rationalint(vx: SplineVectorInput, vy: SplineVectorInput, x: number): [number, number]
```

**See Also:** [`Thiele`](../t-w/Thiele.md) · [`Thielecoeff`](../t-w/Thielecoeff.md) · [`krogh_interpolate`](../j-k/krogh_interpolate.md)
<!-- END GENERATED -->

Integral of a fitted rational model (Mathcad `rationalint`).

## Details

- `rationalint(vx, vy, x)` integrates the rational least-squares fit of the data from the first abscissa to `x` — evaluating the antiderivative in closed form over the fitted `p/q`, not by quadrature; a vector `x` gives one value per entry.

## Examples

### Basic Examples

The area under the fit of a rising data set:

```ts
rationalint([0, 1, 2], [1, 1.5, 1.8], 0.5); // => [1.2857142857142856, 0.0857142857142857]
```

## See Also

[`rationalfit`](rationalfit.md) builds the model this integrates, and [`fnint`](../f-2/fnint.md) is the spline counterpart.
