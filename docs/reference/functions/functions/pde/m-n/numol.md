# numol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-solvers/numol-pdesolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-solvers/numol-pdesolve.ts)

**Surfaces:** functions export

**Usage**

```ts
numol(options: NumolOptions): NumolResult
numol(xEndpts: readonly [number, number], xPts: number, tEndpts: readonly [number, number], tPts: number, numPDE: number, numPAE: number, pdeFn: NumolOptions['pdeFn'], bcLeft: NumolBCEntry | NumolBCEntry[], bcRight: NumolBCEntry | NumolBCEntr...
numol(arg0: NumolOptions | readonly [number, number], xPtsArg?: number, tEndptsArg?: readonly [number, number], tPtsArg?: number, numPDEArg?: number, numPAEArg?: number, pdeFnArg?: NumolOptions['pdeFn'], bcLeftArg?: NumolBCEntry | NumolBCEntr...
```

**See Also:** [`pdesolve`](../p-r/pdesolve.md)
<!-- END GENERATED -->

Mathcad-compatible method-of-lines solver for 1-D PDE/PDAE systems.

## Details

- `numol(options)` evolves `numPDE` parabolic or hyperbolic PDEs plus `numPAE` coupled algebraic constraints on `[xEndpts, tEndpts]` grids: `pdeFn(x, t, u, ux, uxx)[k]` is `∂u_k/∂t` for `k < numPDE` and the algebraic constraint `0 = rhs[k]` afterwards.
- Boundary conditions are one `NumolBCEntry` per component per side — `{ type: 'dirichlet' | 'neumann' | 'robin', value, alpha?, beta? }` — and `icFn(x)` seeds the state; a second positional overload accepts the same fields as flat arguments.
- Hyperbolic second-order equations are reduced automatically to the first-order system `[u, u_t]`.
- The result `{ x, t, u, components, numPDE, numPAE }` also carries smooth callable evaluators.

## Examples

### Basic Examples

```ts
const r = numol({
  xEndpts: [0, 1],
  xPts: 11,
  tEndpts: [0, 0.1],
  tPts: 6,
  numPDE: 1,
  numPAE: 0,
  pdeFn: (x, t, u, ux) => [ux, 0.5],
  bcLeft: { type: 'dirichlet', value: 0 },
  bcRight: { type: 'dirichlet', value: 0 },
  icFn: () => 0,
});
Object.keys(r).join(','); // => 'x,t,u,components,numPDE,numPAE'
```

## See Also

[`pdesolve`](../p-r/pdesolve.md) is the higher-level wrapper, and [`pdepe`](../p-r/pdepe.md) is the finite-volume counterpart.
