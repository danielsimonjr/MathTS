# solvepde

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-solvers/solve-pde.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-solvers/solve-pde.ts)

**Surfaces:** functions export

**Usage**

```ts
solvepde(model: PDEModelView, tlist?: number[]): StationaryResults | TimeDependentResults
```

**See Also:** [`solveFEModel`](solveFEModel.md)
<!-- END GENERATED -->

Solves a `PDEModel` (stationary or transient, MATLAB `solvepde`).

## Details

- `solvepde(model, tlist?)` without `tlist` solves the stationary elliptic system (direct/Krylov solve with nonlinearity iterations when coefficients or radiation BCs depend on state) and returns `StationaryResults`; with `tlist` it time-integrates the parabolic (`d != 0`) or hyperbolic (`m != 0`) system — TR-BDF2 or Newmark-β — and returns `TimeDependentResults`.
- Stationary results expose `evaluateSolution`/`evaluateGradient`/`interpolateSolution`, a `NumEquations` for the coupled count, and the mesh behind the solve.
- The solver needs a mesh ([`generateMesh`](="../e-f/generateMesh.md")) and coefficient assignments; without a Dirichlet condition a pure-Neumann Laplace operator is singular and the solution diverges.

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
generateMesh(m);
specifyCoefficients(m, { m: 0, d: 1, c: 1, a: 0, f: 1 });
applyBoundaryCondition(m, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
const r = solvepde(m);
r.kind; // => 'StationaryResults'
Number(evaluateSolution(r, 0.5, 0.5).toFixed(6)); // => 0.073453
```

## See Also

[`solveFEModel`](solveFEModel.md), [`solvepdeeig`](solvepdeeig.md), and [`evaluateSolution`](../e-f/evaluateSolution.md).
