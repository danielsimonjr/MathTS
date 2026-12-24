# ElectricCurrentPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-components.ts)

**Surfaces:** functions export

**Usage**

```ts
ElectricCurrentPDEComponent(vars: PDEVariablesInput, pars?: PDEElectricCurrentParams): PDEComponentDescriptor
```

**See Also:** [`AcousticPDEComponent`](../a-d/AcousticPDEComponent.md) · [`ElectrostaticPDEComponent`](ElectrostaticPDEComponent.md) · [`FluidFlowPDEComponent`](FluidFlowPDEComponent.md) · [`HeatTransferPDEComponent`](../g-l/HeatTransferPDEComponent.md) · [`HelmholtzPDEComponent`](../g-l/HelmholtzPDEComponent.md)
<!-- END GENERATED -->

Wolfram-style DC conduction component `-∇·(σ ∇V) = Q_j`.

## Details

- `ElectricCurrentPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'ElectricCurrentPDEComponent'`.
- Parameters: `ElectricConductivity` `σ` (default `1`) and the volumetric `CurrentSource` `Q_j` (default `0`).
- The mapped assembly coefficients are `m: 0, d: 0, c: σ, a: 0, f: Q_j`.

## Examples

### Basic Examples

```ts
const d = ElectricCurrentPDEComponent(['V', ['x', 'y']], { ElectricConductivity: 2 });
d.kind; // => 'ElectricCurrentPDEComponent'
```

## See Also

[`ElectrostaticPDEComponent`](ElectrostaticPDEComponent.md) for the permittivity form, and [`MagneticPDEComponent`](../m-n/MagneticPDEComponent.md).
