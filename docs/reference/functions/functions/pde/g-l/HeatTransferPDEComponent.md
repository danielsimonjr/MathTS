# HeatTransferPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-components.ts)

**Surfaces:** functions export

**Usage**

```ts
HeatTransferPDEComponent(vars: PDEVariablesInput, pars?: PDEHeatTransferParams): PDEComponentDescriptor
```

**See Also:** [`AcousticPDEComponent`](../a-d/AcousticPDEComponent.md) · [`ElectricCurrentPDEComponent`](../e-f/ElectricCurrentPDEComponent.md) · [`ElectrostaticPDEComponent`](../e-f/ElectrostaticPDEComponent.md) · [`FluidFlowPDEComponent`](../e-f/FluidFlowPDEComponent.md) · [`HelmholtzPDEComponent`](HelmholtzPDEComponent.md)
<!-- END GENERATED -->

Wolfram-style heat-transfer component `ρ c_p ∂T/∂t + ρ c_p (v · ∇T) - ∇·(k ∇T) = Q`.

## Details

- `HeatTransferPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'HeatTransferPDEComponent'`.
- Parameters: `ThermalConductivity` `k` (default `1`), `MassDensity` `ρ` (default `1`), `SpecificHeatCapacity` `c_p` (default `1`), an optional advecting velocity `HeatTransferVelocity` `v`, `Conservative` (default `false`, choosing the convection form) and the volumetric `HeatSource` `Q` (default `0`).
- The descriptor carries the term list (diffusion, optional convection, source) and the mapped assembly coefficients.

## Examples

### Basic Examples

```ts
const d = HeatTransferPDEComponent(['T', ['x', 'y']], { ThermalConductivity: 2 });
d.kind; // => 'HeatTransferPDEComponent'
d.parameters.ThermalConductivity; // => 2
```

## See Also

[`MassTransportPDEComponent`](../m-n/MassTransportPDEComponent.md), and [`materialProperties`](../m-n/materialProperties.md) carries the same physics at the model level.
