# MagneticPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-field-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-field-components.ts)

**Surfaces:** functions export

**Usage**

```ts
MagneticPDEComponent(vars: PDEVariablesInput, pars: PDEMagneticParams = {}): PDEComponentDescriptor
```

**See Also:** [`MagnetostaticPDEComponent`](MagnetostaticPDEComponent.md) · [`SolidMechanicsPDEComponent`](../s-w/SolidMechanicsPDEComponent.md)
<!-- END GENERATED -->

Wolfram-style magnetic field component for 2-D/3-D magnetic simulations.

## Details

- `MagneticPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'MagneticPDEComponent'`.
- Parameters: `RelativePermeability` `μr` (default `1`), `VacuumPermeability` `μ₀` (H/m, default `1.25663706212e-6`), `ExternalCurrentSource` (`J_z` in 2-D, `[Jx, Jy, Jz]` in 3-D, default `0`), `ElectricalConductivity` `σ` (default `1`, needs a time variable or `Frequency`) and the time-harmonic `Frequency` `ω`.
- A magnetostatic current-free region is the special case [`MagnetostaticPDEComponent`](MagnetostaticPDEComponent.md) covers.

## Examples

### Basic Examples

```ts
const d = MagneticPDEComponent(['A', ['x', 'y']]);
d.kind; // => 'MagneticPDEComponent'
```

## See Also

[`MagnetostaticPDEComponent`](MagnetostaticPDEComponent.md) for the scalar-potential special case, and [`ElectrostaticPDEComponent`](../e-f/ElectrostaticPDEComponent.md).
