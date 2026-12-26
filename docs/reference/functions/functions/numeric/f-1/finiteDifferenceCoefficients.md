# finiteDifferenceCoefficients

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/root-finding/finite-differences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/root-finding/finite-differences.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
finiteDifferenceCoefficients(derivOrder: number, offsets: readonly number[]): number[]
finiteDifferenceCoefficients(derivOrder: number, offsets: VectorMatrix): OutputMatrix
finiteDifferenceCoefficients(derivOrder: number, offsets: readonly number[] | VectorMatrix): number[] | OutputMatrix
```

**See Also:** [`fixedPoint`](fixedPoint.md) · [`ridders`](../r-1/ridders.md)
<!-- END GENERATED -->

Coefficients of a finite-difference stencil.

## Details

- `finiteDifferenceCoefficients(order, grid)` returns the weights so that `sum_k w_k f(grid_k) = f^(order)(0)` up to the order the grid supports; the classic stencils fall out as special cases.
- The grid is an arbitrary list of real offsets, so skew and multi-point stencils build the same way.

## Examples

### Basic Examples

The central first-derivative weights on `[-1, 0, 1]`:

```ts
finiteDifferenceCoefficients(1, [-1, 0, 1]); // => [-0.5, 0, 0.5]
```

The second-derivative weights on `[0, 1, 2]`:

```ts
finiteDifferenceCoefficients(2, [0, 1, 2]); // => [1, -2, 1]
```

## See Also

`gradient-nd` and the [`differentiate`](../d/differentiate.md) family are the consumers of these weights, and [`newtonCotes`](../n/newtonCotes.md) builds quadrature instead of differentiation weights.
