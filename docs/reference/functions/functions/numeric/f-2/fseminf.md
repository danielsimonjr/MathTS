# fseminf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/constrained-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/constrained-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
fseminf(fun: (x: number[]) => number, x0: readonly number[], semiInfCons: readonly SemiInfiniteConstraint[], opts: FseminfOptions = {}): OptimizeResult
```

**See Also:** [`fminCobyla`](../f-1/fminCobyla.md) · [`fminSlsqp`](../f-1/fminSlsqp.md) · [`fmincon`](../f-1/fmincon.md)
<!-- END GENERATED -->

Semi-infinite constrained minimization (MATLAB `fseminf`).

## Details

- `fseminf(fun, x0, semiInfCons, opts?)` minimizes the scalar objective subject to `K_j(x, theta) <= 0` for every `theta` in `domain_j` — one `{ fun, domain }` record per constraint — plus the linear, nonlinear and box constraints of `opts`.
- The Blankenship-Falk / exchange algorithm discretizes each domain, solves the finite program by SQP, locates each `K_j`'s maximizer by a dense search with Brent refinement, and appends violating points until the worst violation is under `tol` (default `1e-6`); `initialGridSize` (default `25`) and `maxOuter` (default `25`) set the discretization and exchange budgets.
- The result's `maxcv` reports the worst semi-infinite and standard constraint violation.

## Examples

### Basic Examples

Chebyshev minimax: the best linear approximation `a + b t` to `t^2` over `[0, 1]`, whose error is `1/8`:

```ts
const r = fseminf(
  (x) => x[2],
  [0, 1, 0.5],
  [
    { fun: (x, th) => x[0] + x[1] * th - th * th - x[2], domain: [0, 1] },
    { fun: (x, th) => th * th - x[0] - x[1] * th - x[2], domain: [0, 1] },
  ],
  { tol: 1e-5 }
);
r.success; // => true
r.x; // => [-0.12499999999977728, 0.9999999999994271, 0.12500000000009526]
```

## See Also

[`fminimax`](fminimax.md) finitizes the objectives, and [`fmincon`](../f-1/fmincon.md) carries the inner SQP solve.
