# createPDEResults

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-results/results-classes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-results/results-classes.ts)

**Surfaces:** functions export

**Usage**

```ts
createPDEResults(modelOrMesh: ResultsModelInput | FEMesh, u: number[] | number[][], tlistOrLambda?: number[], resultType?: 'stationary' | 'time-dependent' | 'eigen'): StationaryResults | TimeDependentResults | EigenResults
```

<!-- END GENERATED -->

Constructs results objects from raw nodal data (MATLAB `createPDEResults`).

## Details

- `createPDEResults(modelOrMesh, u, tlistOrLambda?, resultType?)` wraps a model (whose `Mesh` is set) or an `FEMesh` together with raw nodal solution data into a `StationaryResults`, `TimeDependentResults` (with `tlist`) or `EigenResults` (with `lambda`) — the same classes the solvers return, so `evaluateSolution` and friends work on hand-built results.
- `u` must be a non-empty vector or matrix matching the mesh node count; `resultType` names which class to build.

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
generateMesh(m);
const nodal = new Array(m.Mesh.NumNodes).fill(1);
const r = createPDEResults(m.Mesh, nodal, undefined, 'stationary');
r.kind; // => 'StationaryResults'
```

## See Also

[`evaluateSolution`](../e-f/evaluateSolution.md) reads the wrapped results, and [`solvepde`](../s-w/solvepde.md) produces them from a full solve.
