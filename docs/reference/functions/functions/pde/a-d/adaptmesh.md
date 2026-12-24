# adaptmesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-solvers/adapt-mesh.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-solvers/adapt-mesh.ts)

**Surfaces:** functions export

**Usage**

```ts
adaptmesh(modelOrGeom: PDEModel | PDEGeometry | number[][], coeffsOrOpts?: PDECoefficientsOptions | PDEAdaptOptions, optionsArg?: PDEAdaptOptions): AdaptMeshResult
```

<!-- END GENERATED -->

Adaptive solve-estimate-mark-refine loop for a stationary PDE (MATLAB `adaptmesh`).

## Details

- `adaptmesh(modelOrGeom, coeffsOrOpts?, optionsArg?)` runs the adaptive FEM loop: solve on the current P1 mesh, estimate the a posteriori error indicator `η_K` per triangle from interior gradient-jump flux residuals, mark with Dörfler bulk marking, and refine the marked elements.
- Returns an `AdaptMeshResult` with the nodal solution `u` and the final classic matrices `p` (2 × Np), `e` (7 × Ne), `t` (4 × Nt).
- The model must carry its coefficients (specifyCoefficients ran) before the loop starts; the option object carries the refinement knobs, and the result adds `mesh`, `results`, `errorIndicators` and `iterations` to the classic matrices.

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
specifyCoefficients(m, { m: 0, d: 1, c: 1, a: 0, f: 1 });
const r = adaptmesh(m);
typeof r.u; // => 'object'
```

## See Also

[`solvepde`](../s-w/solvepde.md) solves on a fixed mesh, and [`refinemesh`](../p-r/refinemesh.md) refines uniformly instead.
