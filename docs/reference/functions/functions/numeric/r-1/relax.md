# relax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/poisson-pde.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/poisson-pde.ts)

**Surfaces:** functions export

**Usage**

```ts
relax(f: readonly (readonly number[])[], u: readonly (readonly number[])[], opts?: RelaxOptions): number[][]
relax(a: readonly (readonly number[])[], b: readonly (readonly number[])[], c: readonly (readonly number[])[], d: readonly (readonly number[])[], e: readonly (readonly number[])[], f: readonly (readonly number[])[], u: readonly (readonly numb...
relax(a: readonly (readonly number[])[], b: readonly (readonly number[])[], c?: readonly (readonly number[])[] | RelaxOptions, d?: readonly (readonly number[])[], e?: readonly (readonly number[])[], f?: readonly (readonly number[])[], u?: rea...
```

**See Also:** [`multigrid`](../m/multigrid.md)
<!-- END GENERATED -->

SOR relaxation of a 2-D elliptic grid equation (Mathcad `relax`).

## Details

- `relax(a, b, c, d, e, f, u, rjac)` solves the nine-point stenciled equation by successive over-relaxation with red-black ordering and Chebyshev-accelerated spectral radius `rjac`; the outer ring of `u` holds the Dirichlet boundary.
- The two-argument shorthand `relax(f, u, opts?)` runs the Poisson case with unit stencil coefficients and the Chebyshev radius implied by the grid size; `opts.tol` and `opts.maxIter` bound it.
- The grid must be square with `N >= 3` per side.

## Examples

### Basic Examples

A single interior source sinks the center:

```ts
relax(
  [
    [0, 0, 0],
    [0, -1, 0],
    [0, 0, 0],
  ],
  [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
);
// => [[0, 0, 0], [0, 0.25, 0], [0, 0, 0]]
```

## See Also

[`multigrid`](../m/multigrid.md) accelerates the same problems by V-cycles, and [`solveParabolicPDE`](../s-2/solveParabolicPDE.md) advances in time.
