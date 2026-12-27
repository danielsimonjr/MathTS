# pdesolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-solvers/numol-pdesolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-solvers/numol-pdesolve.ts)

**Surfaces:** functions export

**Usage**

```ts
pdesolve(options: PDESolveOptions): PDESolveResult
```

**See Also:** [`numol`](../m-n/numol.md)
<!-- END GENERATED -->

Structured 1-D PDE solver with smooth evaluators (Mathcad `Pdesolve`).

## Details

- `pdesolve(options)` runs the same method-of-lines core as [`numol`](../m-n/numol.md) from a friendlier option record: `pde` is the right-hand side (returning `u_tt` when `order === 2`), `bcLeft`/`bcRight` are the boundary entries, `u0` (and `ut0` for waves) seed the state, and `xPts`/`tPts` default to `41`/`21`.
- The result carries smooth callable evaluators `evaluate(x, t)` and `ux(x, t)` over the solution, so any point can be read off the grid.

## Examples

### Basic Examples

```ts
const r = pdesolve({
  xEndpts: [0, 1],
  tEndpts: [0, 0.1],
  xPts: 11,
  tPts: 6,
  pde: (x, t, u, ux) => [ux, 0.5],
  bcLeft: { type: 'dirichlet', value: 0 },
  bcRight: { type: 'dirichlet', value: 0 },
  u0: () => 0,
});
r.x.length; // => 11
```

## See Also

[`numol`](../m-n/numol.md) exposes the raw component matrices, and [`pdepe`](pdepe.md) the finite-volume form.
