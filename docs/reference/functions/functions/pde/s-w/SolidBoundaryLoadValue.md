# SolidBoundaryLoadValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-boundary-fluxes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-boundary-fluxes.ts)

**Surfaces:** functions export

**Usage**

```ts
SolidBoundaryLoadValue(predicate: PDEBoundaryPredicate, vars: PDEVariablesInput, pars: PDESolidBoundaryLoadParams): PDENeumannDescriptor
```

**See Also:** [`MassImpermeableBoundaryValue`](../m-n/MassImpermeableBoundaryValue.md) · [`NeumannBoundaryUnitNormal`](../m-n/NeumannBoundaryUnitNormal.md)
<!-- END GENERATED -->

Wolfram-style boundary load condition for solid mechanics.

## Details

- `SolidBoundaryLoadValue(predicate, vars, pars)` builds a frozen `PDENeumannDescriptor` implementing the boundary traction `σ · n = t - p n + F / A` as a [`NeumannValue`](../m-n/NeumannValue.md) with one component per axis.
- Parameters: `Pressure` `p` (positive pushes against the surface, i.e. `-p n`), `Traction` `t` (force per boundary area, one component per axis), `Force` `F` (total force, needs `BoundaryArea`) and `BoundaryArea` (3-D area, or 2-D length times thickness).
- Unknown parameter names throw; a `Force` without `BoundaryArea` is rejected.

## Examples

### Basic Examples

```ts
const d = SolidBoundaryLoadValue((x) => x === 0, ['u', ['x', 'y']], { Pressure: 1 });
d.kind; // => 'NeumannValue'
```

## See Also

[`SolidMechanicsPDEComponent`](SolidMechanicsPDEComponent.md) and [`NeumannValue`](../m-n/NeumannValue.md).
