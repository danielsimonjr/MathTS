# applyBoundaryCondition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/pde-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/pde-model.ts)

**Surfaces:** functions export

**Usage**

```ts
applyBoundaryCondition(model: PDEModel, type: PDEBoundaryConditionType, regionType: PDERegionTypeInput, regionID: number | number[], options?: PDEBoundaryConditionOptions): PDEBoundaryCondition
```

**See Also:** [`createpde`](createpde.md) · [`setInitialConditions`](../s-w/setInitialConditions.md) · [`specifyCoefficients`](../s-w/specifyCoefficients.md)
<!-- END GENERATED -->

Applies a Dirichlet, Neumann, mixed or periodic boundary condition.

## Details

- `applyBoundaryCondition(model, type, regionType, regionID, options?)` records one condition on `Edge` (2-D), `Face` (3-D) or `Vertex` regions; `dirichlet` takes `u` (and optionally `h`), `neumann` takes `g` and optionally `q` (Robin when both are set), `periodic` takes a periodic map.
- `type` must be exactly `'dirichlet'`, `'neumann'`, `'mixed'` or `'periodic'` — `'robin'` throws `TypeError`; the Robin form is a `neumann` condition with both `g` and `q`.
- `options.EquationIndex` restricts the condition to a subset of the coupled equations.
- The model records the assignment in `model.BoundaryConditions`, last match wins per region; [`findBoundaryConditions`](../e-f/findBoundaryConditions.md) reads them back by region.

## Examples

### Basic Examples

```ts
const m = createpde(1);
const bc = applyBoundaryCondition(m, 'dirichlet', 'Edge', 1, { u: 0 });
bc.Type; // => 'dirichlet'
bc.RegionID; // => [1]
```

### Scope

```ts
const m = createpde(1);
const bc = applyBoundaryCondition(m, 'neumann', 'Edge', 2, { g: 1, q: 0 });
bc.g; // => 1
bc.q; // => 0
m.BoundaryConditions.length; // => 1
```

### Possible Issues

```ts
const m = createpde(1);
let rejected = false;
try {
  applyBoundaryCondition(m, 'robin', 'Edge', 1, { g: 1, q: 1 });
} catch (e) {
  rejected = e instanceof TypeError;
}
rejected; // => true
```

## See Also

[`findBoundaryConditions`](../e-f/findBoundaryConditions.md) reads the recorded conditions, and [`vertexBC`](../s-w/vertexBC.md), [`edgeBC`](../e-f/edgeBC.md) and [`faceBC`](../e-f/faceBC.md) are the descriptor form of the same call.
