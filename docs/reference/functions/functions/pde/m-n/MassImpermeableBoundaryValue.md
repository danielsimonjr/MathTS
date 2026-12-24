# MassImpermeableBoundaryValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-boundary-fluxes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-boundary-fluxes.ts)

**Surfaces:** functions export

**Usage**

```ts
MassImpermeableBoundaryValue(predicate: PDEBoundaryPredicate, vars: PDEVariablesInput, pars: PDEMassImpermeableParams = {}): PDENeumannDescriptor
```

**See Also:** [`NeumannBoundaryUnitNormal`](NeumannBoundaryUnitNormal.md) · [`SolidBoundaryLoadValue`](../s-w/SolidBoundaryLoadValue.md)
<!-- END GENERATED -->

Wolfram-style no-flux boundary condition `n · (-D ∇c + v c) = 0`.

## Details

- `MassImpermeableBoundaryValue(predicate, vars, pars?)` builds a frozen `PDENeumannDescriptor` with `kind: 'MassImpermeableBoundaryValue'`: no mass crosses the boundary.
- `predicate` selects the boundary subset, `vars` carries the transported species, and `pars` may refine `MassConvectionVelocity` and `ModelForm` (`'NonConservative'` default, `'Conservative'`).
- In the conservative form this is the natural zero-flux condition; in the non-conservative form the natural flux is `n · D ∇c`, so the descriptor fixes the convection part instead.

## Examples

### Basic Examples

```ts
const d = MassImpermeableBoundaryValue((x) => x === 0, ['c', ['x']]);
d.kind; // => 'NeumannValue'
```

## See Also

[`MassTransportPDEComponent`](MassTransportPDEComponent.md) and [`NeumannValue`](NeumannValue.md).
