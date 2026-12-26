# WavePDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-scalar-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-scalar-components.ts)

**Surfaces:** functions export

**Usage**

```ts
WavePDEComponent(vars: PDEVariablesInput, pars: PDEWaveParams = {}): PDEComponentDescriptor
```

**See Also:** [`MassTransportPDEComponent`](../m-n/MassTransportPDEComponent.md) · [`PoissonPDEComponent`](../p-r/PoissonPDEComponent.md) · [`SchrodingerPDEComponent`](SchrodingerPDEComponent.md)
<!-- END GENERATED -->

Wolfram-style wave component `∂²u/∂t² + γ ∂u/∂t - ∇·(c² ∇u) - f = 0`.

## Details

- `WavePDEComponent(vars, pars?)` builds a `PDEComponentDescriptor` with `kind: 'WavePDEComponent'`; `vars` must name a time variable — a purely spatial `vars` throws `WavePDEComponent: vars must name a time variable`.
- Parameters: `WavePropagationSpeed` (default `1`), `DampingCoefficient` `γ` (default `0`) and `WaveSource` `f` (default `0`).
- The diffusion coefficient is the square of the speed. Nonzero damping adds a first time derivative, and a nonzero source adds a source term.

## Examples

### Basic Examples

```ts
const d = WavePDEComponent(['u', ['x', 'y'], 't'], { WavePropagationSpeed: 2 });
d.kind; // => 'WavePDEComponent'
d.toCoefficients().c; // => 4
```

### Possible Issues

```ts
let rejected = false;
try {
  WavePDEComponent(['u', ['x', 'y']]);
} catch (e) {
  rejected = e instanceof TypeError;
}
rejected; // => true
```

## See Also

[`HelmholtzPDEComponent`](../g-l/HelmholtzPDEComponent.md) is the frequency-domain analogue, and [`solvepde`](solvepde.md) solves the time-domain system.
