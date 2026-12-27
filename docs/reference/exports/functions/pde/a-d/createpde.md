# createpde

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/pde-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/pde-model.ts)

**Surfaces:** functions export

**Usage**

```ts
createpde(N = 1): PDEModel
```

**See Also:** [`applyBoundaryCondition`](applyBoundaryCondition.md) · [`setInitialConditions`](../s-w/setInitialConditions.md) · [`specifyCoefficients`](../s-w/specifyCoefficients.md)
<!-- END GENERATED -->

Creates an empty general-form PDE model container.

## Details

- `createpde(N)` builds a `PDEModel` for `N` coupled equations (`N >= 1`, default `1`); `N = 0` or a fraction throws `RangeError`.
- The model solves the general form `m ∂²u/∂t² + d ∂u/∂t - ∇·(c ∇u) + a u = f` with per-subdomain piecewise coefficients, and records every coefficient, boundary and initial condition assignment in order, last match wins per region.
- Attach a geometry with `model.Geometry = ...` or `importGeometry(model, ...)`, mesh it with `generateMesh(model)`, then solve with [`solvepde`](../s-w/solvepde.md).

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.PDESystemSize; // => 1
createpde(3).PDESystemSize; // => 3
```

### Possible Issues

```ts
let rejected = false;
try {
  createpde(0);
} catch (e) {
  rejected = e instanceof RangeError;
}
rejected; // => true
```

## See Also

[`specifyCoefficients`](../s-w/specifyCoefficients.md) sets the equation data, [`applyBoundaryCondition`](applyBoundaryCondition.md) constrains the boundary, and [`solvepde`](../s-w/solvepde.md) solves the model.
