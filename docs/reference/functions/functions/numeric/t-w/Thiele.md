# Thiele

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/pointwise-interpolants/node-interpolants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/pointwise-interpolants/node-interpolants.ts)

**Surfaces:** functions export

**Usage**

```ts
Thiele(vx: SplineVectorInput, coeff: SplineVectorInput, x: number): number
Thiele(vx: SplineVectorInput, coeff: SplineVectorInput, x: SplineVectorInput): number[]
Thiele(vx: SplineVectorInput, coeff: SplineVectorInput, x: number | SplineVectorInput): number | number[]
```

**See Also:** [`Thielecoeff`](Thielecoeff.md) · [`krogh_interpolate`](../j-k/krogh_interpolate.md) · [`rationalint`](../r-1/rationalint.md)
<!-- END GENERATED -->

Thiele continued-fraction interpolation (Mathcad `Thiele`).

## Details

- `Thiele(vx, coeff, x)` evaluates the continued fraction built from the inverse differences of the data — one value per query point.
- The coefficients come from [`Thielecoeff`](Thielecoeff.md), which reproduces the points exactly; rational data of low degree collapses the fraction early.

## Examples

### Basic Examples

The reciprocal function `1/x` interpolated, read at 4:

```ts
const vx = [0, 1, 2];
Thiele(vx, Thielecoeff(vx, [1, 0.5, 1 / 3]), 4); // => 0.2
1 / 4; // => 0.25
```

The samples are `1/(x + 1)`, whose continuation reads `1/5 = 0.2` at `x = 4`:

## See Also

[`Thielecoeff`](Thielecoeff.md) builds the coefficients, and [`barycentric_interpolate`](../b-1/barycentric_interpolate.md) is the polynomial route.
