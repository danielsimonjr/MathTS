# FluidFlowPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-components.ts)

**Surfaces:** functions export

**Usage**

```ts
FluidFlowPDEComponent(vars: PDEVariablesInput, pars?: PDEFluidFlowParams): PDEComponentDescriptor
```

**See Also:** [`AcousticPDEComponent`](../a-d/AcousticPDEComponent.md) · [`ElectricCurrentPDEComponent`](ElectricCurrentPDEComponent.md) · [`ElectrostaticPDEComponent`](ElectrostaticPDEComponent.md) · [`HeatTransferPDEComponent`](../g-l/HeatTransferPDEComponent.md) · [`HelmholtzPDEComponent`](../g-l/HelmholtzPDEComponent.md)
<!-- END GENERATED -->

Wolfram-style fluid-flow component for Stokes and Navier-Stokes flow.

## Details

- `FluidFlowPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'FluidFlowPDEComponent'` for incompressible flow `ρ (∂u/∂t + (u·∇)u) - ∇·(μ ∇u) + ∇p = f`, `∇·u = 0`.
- Parameters: `DynamicViscosity` `μ > 0` (default `1`), `MassDensity` `ρ > 0` (default `1`), `FlowModel` (`'Stokes'` default, `'NavierStokes'`), the volumetric `BodyForce` `[fx, fy, fz?]` and `IncompressibilityPenalty` `γ` for the pressure elimination.
- The dependent `vars` carry the velocity components; the `p` pressure appears through the incompressibility term of the descriptor.

## Examples

### Basic Examples

```ts
const d = FluidFlowPDEComponent([
  ['u', 'v'],
  ['x', 'y'],
]);
d.kind; // => 'FluidFlowPDEComponent'
```

## See Also

[`HeatTransferPDEComponent`](../g-l/HeatTransferPDEComponent.md) advects with a prescribed `v` instead of solving the flow.
