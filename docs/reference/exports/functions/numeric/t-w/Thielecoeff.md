# Thielecoeff

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/pointwise-interpolants/node-interpolants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/pointwise-interpolants/node-interpolants.ts)

**Surfaces:** functions export

**Usage**

```ts
Thielecoeff(vx: SplineVectorInput, vy: SplineVectorInput): number[]
```

**See Also:** [`Thiele`](Thiele.md) · [`krogh_interpolate`](../j-k/krogh_interpolate.md) · [`rationalint`](../r-1/rationalint.md)
<!-- END GENERATED -->

Inverse differences of the Thiele continued fraction (Mathcad `Thielecoeff`).

## Details

- `Thielecoeff(vx, vy)` computes the coefficients `a0, a1, ...` of `y = a0 + (x - x0) / (a1 + (x - x1) / (...))` that reproduce the data; a rational function of lower degree ends the list early.
- An infinite inverse difference (equal adjacent values at the wrong order) throws; reordering the points can help.

## Examples

### Basic Examples

The reciprocal of `x + 1` collapses to three coefficients:

```ts
Thielecoeff([0, 1, 2], [1, 0.5, 1 / 3]); // => [1, -2, -1.0000000000000004]
```

## See Also

[`Thiele`](Thiele.md) evaluates the fraction, and [`barycentric_interpolate`](../b-1/barycentric_interpolate.md) interpolates polynomially.
