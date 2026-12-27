# solveParabolicPDE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/solveParabolicPDE.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/solveParabolicPDE.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
solveParabolicPDE(options: NumericSolveParabolicPDEOptions): ParabolicPDESolution
solveParabolicPDE(options: SolveParabolicPDEOptions): ParabolicPDESolution | UnitParabolicPDESolution
solveParabolicPDE(options: SolveParabolicPDEOptions): ParabolicPDESolution | UnitParabolicPDESolution
```

<!-- END GENERATED -->

Method-of-lines 1-D parabolic PDE solver.

## Details

- `solveParabolicPDE(opts)` solves `u_t = D(x) u_xx + c(x) u_x + f(x, t, u)` by the method of lines onto the BDF stiff solver; `opts` names the diffusion, advection and source, the initial field `u0(x)`, the interval `[x0, x1]`, the target time `T`, the point count `nx` and the Dirichlet or Neumann boundary conditions at both ends.
- Plain numbers and consistent units run end to end, the diffusion in `L^2 / tau`, Neumann values in `U / L`.

## Examples

### Basic Examples

The heat kernel check `u_t = u_xx`, `u(x, 0) = sin(pi x)`; the 81-point solve sits just off `e^(-pi^2 T)`:

```ts
const sol = solveParabolicPDE({
  diffusion: 1,
  x0: 0,
  x1: 1,
  T: 0.1,
  nx: 81,
  u0: (x) => Math.sin(Math.PI * x),
  bcLeft: { type: 'dirichlet', value: 0 },
  bcRight: { type: 'dirichlet', value: 0 },
});
sol.u[sol.t.length - 1][40]; // => 0.3727548330366349
Math.exp(-Math.PI * Math.PI * 0.1); // => 0.37270783885343794
```

## See Also

[`multigrid`](../m/multigrid.md) solves the elliptic steady state, and [`relax`](../r-1/relax.md) sweeps it by SOR.
