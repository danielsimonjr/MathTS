# SolidMechanicsPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-field-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-field-components.ts)

**Surfaces:** functions export

**Usage**

```ts
SolidMechanicsPDEComponent(vars: PDEVariablesInput, pars: PDESolidMechanicsParams): PDEComponentDescriptor
```

**See Also:** [`MagneticPDEComponent`](../m-n/MagneticPDEComponent.md) · [`MagnetostaticPDEComponent`](../m-n/MagnetostaticPDEComponent.md)
<!-- END GENERATED -->

Wolfram-style linear-elasticity (solid mechanics) component.

## Details

- `SolidMechanicsPDEComponent(vars, pars)` builds a frozen `PDEComponentDescriptor` with `kind: 'SolidMechanicsPDEComponent'` for the displacement field of a linear elastic solid.
- Elastic parameters may be given in any one consistent set: `YoungModulus` (with `PoissonRatio`), `LameParameter` (with `ShearModulus`) or `BulkModulus` (with `ShearModulus`); `MassDensity` (default `1`) applies with a time variable, and `SolidMechanicsModelForm` chooses `'PlaneStress'` (default) or `'PlaneStrain'` in 2-D.
- The `vars` dependent field carries the displacement components, and the descriptor's terms come from the converted Lamé coefficients.

## Examples

### Basic Examples

```ts
const d = SolidMechanicsPDEComponent(
  [
    ['u', 'v'],
    ['x', 'y'],
  ],
  { YoungModulus: 1, PoissonRatio: 0.3 }
);
d.kind; // => 'SolidMechanicsPDEComponent'
```

## See Also

[`SolidBoundaryLoadValue`](SolidBoundaryLoadValue.md) applies a boundary load, and [`femodel`](../e-f/femodel.md) drives the structural analyses.
