# solvepdeeig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-solvers/solve-eig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-solvers/solve-eig.ts)

**Surfaces:** functions export

**Usage**

```ts
solvepdeeig(model: PDEModelView | FEModelView, range: readonly [number, number]): EigenResults
```

<!-- END GENERATED -->

Solves the generalized finite-element eigenvalue problem over an interval (MATLAB `solvepdeeig`).

## Details

- `solvepdeeig(model, range)` solves `K u = λ D u` for `λ ∈ [range[0], range[1]]`; with `d = 0` and `m != 0` it solves the squared modal problem `K u = λ² M u`, and with `d = m = 0` the unit mass `d = 1` stands in.
- Returns `EigenResults` whose `Eigenvalues` array holds the values found in the interval (one entry on the unit square in the example).

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
generateMesh(m);
specifyCoefficients(m, { m: 0, d: 0, c: 1, a: 0, f: 0 });
applyBoundaryCondition(m, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
const r = solvepdeeig(m, [0, 50]);
r.kind; // => 'EigenResults'
```

## See Also

[`solvepde`](solvepde.md) for the non-eigen solves, and [`SchrodingerPDEComponent`](SchrodingerPDEComponent.md) builds `H ψ = E ψ` models for it.
