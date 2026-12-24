# AcousticPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-components.ts)

**Surfaces:** functions export

**Usage**

```ts
AcousticPDEComponent(vars: PDEVariablesInput, pars?: PDEAcousticParams): PDEComponentDescriptor
```

**See Also:** [`ElectricCurrentPDEComponent`](../e-f/ElectricCurrentPDEComponent.md) · [`ElectrostaticPDEComponent`](../e-f/ElectrostaticPDEComponent.md) · [`FluidFlowPDEComponent`](../e-f/FluidFlowPDEComponent.md) · [`HeatTransferPDEComponent`](../g-l/HeatTransferPDEComponent.md) · [`HelmholtzPDEComponent`](../g-l/HelmholtzPDEComponent.md)
<!-- END GENERATED -->

Wolfram-style acoustic pressure component.

## Details

- `AcousticPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'AcousticPDEComponent'`.
- Parameters: `SoundSpeed` `c_s` (m/s, default `343`, the medium default of air), `MassDensity` `ρ` (kg/m³, default `1.225`), `Frequency` `ω` and the acoustic source `Q` (default `0`).
- Time domain (a time variable present): `(1/(ρ c²)) ∂²p/∂t² - ∇·((1/ρ) ∇p) = Q`. Frequency domain (no time variable): `-∇·((1/ρ) ∇p) - (ω²/(ρ c²)) p = Q`, the Helmholtz form.

## Examples

### Basic Examples

```ts
const d = AcousticPDEComponent(['u', ['x', 'y']], { WaveSpeed: 343 });
d.parameters.SoundSpeed; // => 343
```

### Scope

```ts
const d = AcousticPDEComponent(['u', ['x', 'y']]);
d.parameters.MassDensity; // => 1.225
```

## See Also

[`HelmholtzPDEComponent`](../g-l/HelmholtzPDEComponent.md) for the plain frequency-domain form, and [`farFieldBC`](../e-f/farFieldBC.md) for the exterior boundary.
