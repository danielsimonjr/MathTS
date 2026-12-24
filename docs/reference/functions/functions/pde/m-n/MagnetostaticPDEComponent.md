# MagnetostaticPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-field-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-field-components.ts)

**Surfaces:** functions export

**Usage**

```ts
MagnetostaticPDEComponent(vars: PDEVariablesInput, pars: PDEMagnetostaticParams = {}): PDEComponentDescriptor
```

**See Also:** [`MagneticPDEComponent`](MagneticPDEComponent.md) · [`SolidMechanicsPDEComponent`](../s-w/SolidMechanicsPDEComponent.md)
<!-- END GENERATED -->

Wolfram-style magnetostatic scalar potential component.

## Details

- `MagnetostaticPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'MagnetostaticPDEComponent'` for the magnetic scalar potential of a current-free region, `H = -∇V_m`: `-∇·(μ₀ μr ∇V_m) - ρ_m = 0`.
- Parameters: `RelativePermeability` `μr` (default `1`), `VacuumPermeability` `μ₀` (H/m, default `1.25663706212e-6`) and `MagneticChargeDensity` `ρ_m = -μ₀ ∇·M` of a magnetization `M` (default `0`).

## Examples

### Basic Examples

```ts
const d = MagnetostaticPDEComponent(['V', ['x', 'y']]);
d.kind; // => 'MagnetostaticPDEComponent'
```

## See Also

[`MagneticPDEComponent`](MagneticPDEComponent.md) for the full field model, and [`ElectrostaticPDEComponent`](../e-f/ElectrostaticPDEComponent.md).
