# MassTransportPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-scalar-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-scalar-components.ts)

**Surfaces:** functions export

**Usage**

```ts
MassTransportPDEComponent(vars: PDEVariablesInput, pars: PDEMassTransportParams = {}): PDEComponentDescriptor
```

**See Also:** [`PoissonPDEComponent`](../p-r/PoissonPDEComponent.md) · [`SchrodingerPDEComponent`](../s-w/SchrodingerPDEComponent.md) · [`WavePDEComponent`](../s-w/WavePDEComponent.md)
<!-- END GENERATED -->

Wolfram-style dilute mass-transport component for one species concentration.

## Details

- `MassTransportPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'MassTransportPDEComponent'`.
- Parameters: `DiffusionCoefficient` `D` (default `1`), `MassConvectionVelocity` `v` (no convection by default), `MassReactionRate` `R` (default `0`, positive values consume the species), `MassSource` `S` (default `0`), and `ModelForm` (`'NonConservative'` default, `'Conservative'`).
- Non-conservative form: `∂c/∂t - ∇·(D ∇c) + v·∇c + R c - S = 0`; conservative form: `∂c/∂t + ∇·(-D ∇c + v c) + R c - S = 0`, with the corresponding flux boundary handling.

## Examples

### Basic Examples

```ts
const d = MassTransportPDEComponent(['u', ['x']]);
d.kind; // => 'MassTransportPDEComponent'
d.parameters.MassReactionRate; // => 0
```

## See Also

[`HeatTransferPDEComponent`](../g-l/HeatTransferPDEComponent.md) and [`MassImpermeableBoundaryValue`](MassImpermeableBoundaryValue.md) for the no-flux boundary.
