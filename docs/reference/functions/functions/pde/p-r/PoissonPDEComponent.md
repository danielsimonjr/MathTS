# PoissonPDEComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-scalar-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-scalar-components.ts)

**Surfaces:** functions export

**Usage**

```ts
PoissonPDEComponent(vars: PDEVariablesInput, pars: PDEPoissonParams = {}): PDEComponentDescriptor
```

**See Also:** [`MassTransportPDEComponent`](../m-n/MassTransportPDEComponent.md) · [`SchrodingerPDEComponent`](../s-w/SchrodingerPDEComponent.md) · [`WavePDEComponent`](../s-w/WavePDEComponent.md)
<!-- END GENERATED -->

Wolfram-style Poisson component `-∇²u - f = 0`.

## Details

- `PoissonPDEComponent(vars, pars?)` builds a frozen `PDEComponentDescriptor` with `kind: 'PoissonPDEComponent'`; the only parameter is `PoissonSourceTerm` (default `1`).
- The descriptor decomposes into the term list of [`DiffusionPDETerm`](../a-d/DiffusionPDETerm.md) and [`SourcePDETerm`](../s-w/SourcePDETerm.md); an unknown parameter name throws.
- The descriptor maps to the assembly coefficients `m: 0, d: 1, c: 1, a: 0, f` for `solvepde`.

## Examples

### Basic Examples

```ts
const d = PoissonPDEComponent(['u', ['x', 'y']]);
d.kind; // => 'PoissonPDEComponent'
d.terms.length; // => 2
```

## See Also

[`LaplacianPDETerm`](../g-l/LaplacianPDETerm.md), [`HelmholtzPDEComponent`](../g-l/HelmholtzPDEComponent.md), and [`solvepde`](../s-w/solvepde.md).
