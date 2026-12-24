# HelmholtzPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-components.ts)

**Surfaces:** functions export

**Usage**

```ts
HelmholtzPDEComponent(vars: PDEVariablesInput, pars?: PDEHelmholtzParams): PDEComponentDescriptor
```

**See Also:** [`AcousticPDEComponent`](../a-d/AcousticPDEComponent.md) · [`ElectricCurrentPDEComponent`](../e-f/ElectricCurrentPDEComponent.md) · [`ElectrostaticPDEComponent`](../e-f/ElectrostaticPDEComponent.md) · [`FluidFlowPDEComponent`](../e-f/FluidFlowPDEComponent.md) · [`HeatTransferPDEComponent`](HeatTransferPDEComponent.md)
<!-- END GENERATED -->

Wolfram-style Helmholtz component `-∇·(c ∇u) - k² u = f`.

## Details

- `HelmholtzPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'HelmholtzPDEComponent'`.
- Parameters: `DiffusionCoefficient` `c` (default `1`), `WaveNumber` `k` (default `1`), an explicit `ReactionCoefficient` `a` that overrides the `-k²` mapping, and the `Source` `f` (default `0`).
- The mapped assembly coefficients are `m: 0, d: 1, c, a: -k²`, so [`solvepde`](../s-w/solvepde.md) solves it steady-state.

## Examples

### Basic Examples

```ts
const d = HelmholtzPDEComponent(['u', ['x', 'y']], { WaveNumber: 2 });
d.kind; // => 'HelmholtzPDEComponent'
d.parameters.WaveNumber; // => 2
d.parameters.ReactionCoefficient; // => -4
```

## See Also

[`AcousticPDEComponent`](../a-d/AcousticPDEComponent.md) derives this form with acoustic scaling, and [`solvepdeeig`](../s-w/solvepdeeig.md) is the eigen solve.
