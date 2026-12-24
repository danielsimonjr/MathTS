# ConservativeConvectionPDETerm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
ConservativeConvectionPDETerm(vars: PDEVariablesInput, velocity: PDECoeffValue): PDETermDescriptor
```

**See Also:** [`ConvectionPDETerm`](ConvectionPDETerm.md) · [`DerivativePDETerm`](DerivativePDETerm.md) · [`DiffusionPDETerm`](DiffusionPDETerm.md) · [`DirichletCondition`](DirichletCondition.md) · [`Inactive`](../g-l/Inactive.md) · [`NeumannValue`](../m-n/NeumannValue.md) · [`PeriodicBoundaryCondition`](../p-r/PeriodicBoundaryCondition.md)
<!-- END GENERATED -->

Wolfram-style conservative convection term descriptor `∇·(v u)`.

## Details

- `ConservativeConvectionPDETerm(vars, velocity)` builds a frozen descriptor with `kind: 'ConservativeConvectionPDETerm'`; the advection is in divergence form, against [`ConvectionPDETerm`](ConvectionPDETerm.md)'s non-conservative `v · ∇u`.
- The descriptor carries the normalized `variables`, the `coefficient` and the `symbolicForm` `Inactive[Div][1 * ...]`.
- `vars` accepts the `{ dependent, independent, time? }` object or the Wolfram tuple; a missing `velocity` throws `TypeError`.

## Examples

### Basic Examples

```ts
const d = ConservativeConvectionPDETerm({ dependent: 'u', independent: ['x'] }, 1);
d.kind; // => 'ConservativeConvectionPDETerm'
d.coefficient; // => 1
```

## See Also

[`ConvectionPDETerm`](ConvectionPDETerm.md) for the non-conservative form, and [`DiffusionPDETerm`](DiffusionPDETerm.md).
