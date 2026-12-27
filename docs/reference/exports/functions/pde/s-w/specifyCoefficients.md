# specifyCoefficients

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/pde-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/pde-model.ts)

**Surfaces:** functions export

**Usage**

```ts
specifyCoefficients(model: PDEModel, options: PDECoefficientsOptions): PDECoefficientAssignment
```

**See Also:** [`applyBoundaryCondition`](../a-d/applyBoundaryCondition.md) · [`createpde`](../a-d/createpde.md) · [`setInitialConditions`](setInitialConditions.md)
<!-- END GENERATED -->

Specifies the PDE coefficients `m, d, c, a, f` globally or per subdomain.

## Details

- `specifyCoefficients(model, options)` records one assignment over `m` (inertia), `d` (damping), `c` (stiffness flux), `a` (reaction) and `f` (source); the assignment stays on `model.EquationCoefficients` in record order, and the last matching assignment wins at assembly time.
- Scope: `options.Face` (2-D) or `options.Cell` (3-D) restricts to subdomain IDs; giving both throws; neither applies the assignment to every region (`All`).
- `options.Elasticity` switches the assignment to the linear-elasticity parameter set (Young's modulus, Poisson's ratio, plane type, mass density) for structural models.
- Coefficient values may be constants, functions of location, or interpolation handles, matching the MATLAB acceptances; [`findCoefficients`](../e-f/findCoefficients.md) returns the last matching assignment for a region.

## Examples

### Basic Examples

```ts
const m = createpde(1);
const a = specifyCoefficients(m, { m: 0, d: 1, c: 1, a: 0, f: 1 });
a.m; // => 0
a.c; // => 1
a.f; // => 1
```

### Scope

```ts
const m = createpde(1);
specifyCoefficients(m, { Face: 1, m: 0, d: 1, c: 1, a: 0, f: 2 });
const r = findCoefficients(m, 'Face', 1);
[r.c, r.f]; // => [1, 2]
```

## See Also

[`findCoefficients`](../e-f/findCoefficients.md) reads assignments back, and [`materialProperties`](../m-n/materialProperties.md) carries region-wise material data instead.
