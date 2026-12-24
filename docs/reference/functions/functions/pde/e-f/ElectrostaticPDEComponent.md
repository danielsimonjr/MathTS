# ElectrostaticPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-components.ts)

**Surfaces:** functions export

**Usage**

```ts
ElectrostaticPDEComponent(vars: PDEVariablesInput, pars?: PDEElectrostaticParams): PDEComponentDescriptor
```

**See Also:** [`AcousticPDEComponent`](../a-d/AcousticPDEComponent.md) · [`ElectricCurrentPDEComponent`](ElectricCurrentPDEComponent.md) · [`FluidFlowPDEComponent`](FluidFlowPDEComponent.md) · [`HeatTransferPDEComponent`](../g-l/HeatTransferPDEComponent.md) · [`HelmholtzPDEComponent`](../g-l/HelmholtzPDEComponent.md)
<!-- END GENERATED -->

Wolfram-style electrostatic potential component `-∇·(ε₀ ε_r ∇V) = ρ_f`.

## Details

- `ElectrostaticPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'ElectrostaticPDEComponent'`.
- Parameters: `RelativePermittivity` `ε_r` (default `1`), `ElectricConstant` `ε₀` (default `8.8541878128e-12`, pass `1` for normalized units) and the free `ChargeDensity` `ρ_f` (default `0`).

## Examples

### Basic Examples

```ts
const d = ElectrostaticPDEComponent(['V', ['x', 'y']], { RelativePermittivity: 4 });
d.kind; // => 'ElectrostaticPDEComponent'
```

## See Also

[`ElectricCurrentPDEComponent`](ElectricCurrentPDEComponent.md) for the conductive analogue, and [`MagnetostaticPDEComponent`](../m-n/MagnetostaticPDEComponent.md).
