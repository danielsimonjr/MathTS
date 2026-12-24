# SchrodingerPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-scalar-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-scalar-components.ts)

**Surfaces:** functions export

**Usage**

```ts
SchrodingerPDEComponent(vars: PDEVariablesInput, pars: PDESchrodingerParams = {}): PDEComponentDescriptor
```

**See Also:** [`MassTransportPDEComponent`](../m-n/MassTransportPDEComponent.md) · [`PoissonPDEComponent`](../p-r/PoissonPDEComponent.md) · [`WavePDEComponent`](WavePDEComponent.md)
<!-- END GENERATED -->

Wolfram-style Schrödinger component `H ψ` with `H = -ħ²/(2m) ∇² + V`.

## Details

- `SchrodingerPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'SchrodingerPDEComponent'`.
- Parameters: `ReducedPlanckConstant` (default `1`, natural units), `PlanckConstant` (`h = 2π ħ`, an alternative), `Mass` (default `1`, or one effective mass per axis) and `SchrodingerPotential` `V` (default `0`).
- Without a time variable the descriptor is one real equation with `d = 1`, so [`solvepdeeig`](solvepdeeig.md) returns the energies of `H ψ = E ψ`; with a time variable it is `i ħ ∂ψ/∂t = H ψ` as two real equations for `ψ = u₁ + i u₂`.

## Examples

### Basic Examples

```ts
const d = SchrodingerPDEComponent(['u', ['x', 'y']]);
d.kind; // => 'SchrodingerPDEComponent'
```

## See Also

[`HelmholtzPDEComponent`](../g-l/HelmholtzPDEComponent.md) and [`solvepdeeig`](solvepdeeig.md).
