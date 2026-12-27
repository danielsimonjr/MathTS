# multigrid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/poisson-pde.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/poisson-pde.ts)

**Surfaces:** functions export

**Usage**

```ts
multigrid(M: readonly (readonly number[])[], ncycle = 2): number[][]
```

**See Also:** [`relax`](../r-1/relax.md)
<!-- END GENERATED -->

Full-multigrid solution of the 2-D Poisson problem (Mathcad `multigrid`).

## Details

- `multigrid(M, ncycle?)` solves `grad^2 u = M` on the unit square with homogeneous Dirichlet boundary by the FMG V-cycle (Numerical Recipes section 19.6), returning the solution grid.
- `M` must be square with `(2^k + 1)` cells per side (`k >= 1`, e.g. `3 x 3`, `5 x 5`) and the boundary rows count as the fixed zero border; `ncycle` (default `2`) V-cycles run per level.

## Examples

### Basic Examples

A 2-D point source spreads symmetrically:

```ts
multigrid(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  2
); // => [[0, 0, 0], [0, -0.0625, 0], [0, 0, 0]]
```

## See Also

[`solveParabolicPDE`](../s-2/solveParabolicPDE.md) advances in time instead, and `poissonPDE` of the same module carries the solver internals.
