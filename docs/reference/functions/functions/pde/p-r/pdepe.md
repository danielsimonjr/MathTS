# pdepe

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-solvers/pdepe.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-solvers/pdepe.ts)

**Surfaces:** functions export

**Usage**

```ts
pdepe(m: 0 | 1 | 2, pdefun: PDEPeFun, icfun: PDEPeICFun, bcfun: PDEPeBCFun, xmesh: number[], tspan: number[], options?: PDEPeOptions): PDEPeResult
```

**See Also:** [`pdeval`](pdeval.md)
<!-- END GENERATED -->

Solves a 1-D parabolic-elliptic system with slab/cylindrical/spherical symmetry (MATLAB `pdepe`).

## Details

- `pdepe(m, pdefun, icfun, bcfun, xmesh, tspan, options?)` solves `c(x, t, u, ∂u/∂x) ∂u/∂t = x^-m ∂/∂x (x^m f) + s` — `m = 0` slab, `m = 1` cylindrical, `m = 2` spherical — on a strictly increasing grid `x` (`nx >= 3`) with `nt >= 2` output times.
- Callbacks: `pdefun(x, t, u, dudx) => [c, f, s]`, `icfun(x) => u0`, `bcfun(xl, ul, xr, ur, t) => [pl, ql, pr, qr]` with `pl + ql · fL = 0` on the left and `pr + qr · fR = 0` on the right; nonlinear Dirichlet/Neumann/Robin forms are accepted.
- Spatial discretization is the Skeel–Berzins conservative finite-volume scheme, exact at `x = 0` for `m = 1, 2`; the result `{ sol, u, x, t, m, numEquations }` stores `sol[time][position]` (one more axis per coupled equation).

## Examples

### Basic Examples

```ts
const xmesh = Array.from({ length: 21 }, (_, i) => i / 20);
const r = pdepe(
  0,
  (_x, _t, _u, dudx) => [1, dudx[0], 0],
  (x) => Math.sin(x),
  (_xl, ul, _xr, ur) => [ul[0], 0, ur[0], 0],
  xmesh,
  [0, 0.05, 0.1]
);
r.x.length; // => 21
r.sol[2].slice(0, 3).map((v) => Number(v.toFixed(3))); // => [0, 0.033, 0.066]
```

## See Also

[`pdeval`](pdeval.md) evaluates the solution off the input grid, and [`numol`](../m-n/numol.md) is the line-method solver for wider systems.
