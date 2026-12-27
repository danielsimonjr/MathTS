# ConvectionPDETerm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
ConvectionPDETerm(vars: PDEVariablesInput, velocity: PDECoeffValue): PDETermDescriptor
```

**See Also:** [`ConservativeConvectionPDETerm`](ConservativeConvectionPDETerm.md) · [`DerivativePDETerm`](DerivativePDETerm.md) · [`DiffusionPDETerm`](DiffusionPDETerm.md) · [`DirichletCondition`](DirichletCondition.md) · [`Inactive`](../g-l/Inactive.md) · [`NeumannValue`](../m-n/NeumannValue.md) · [`PeriodicBoundaryCondition`](../p-r/PeriodicBoundaryCondition.md)
<!-- END GENERATED -->

Wolfram-style convection (advection) term descriptor `v · ∇u`.

## Details

- `ConvectionPDETerm(vars, velocity)` builds a descriptor with `kind: 'ConvectionPDETerm'`; the advection is non-conservative, against [`ConservativeConvectionPDETerm`](ConservativeConvectionPDETerm.md)'s divergence form `∇·(v u)`.
- `velocity` is required and may be a constant vector, a function of the location, or an interpolation handle; a function value serializes as `'<fn>'` in the `symbolicForm`.
- `vars` accepts the `{ dependent, independent, time? }` object or the Wolfram tuple.

## Examples

### Basic Examples

```ts
const d = ConvectionPDETerm(['u', ['x']], 1);
d.kind; // => 'ConvectionPDETerm'
```

### Possible Issues

```ts
let rejected = false;
try {
  ConvectionPDETerm(['u', ['x']]);
} catch (e) {
  rejected = e instanceof TypeError;
}
rejected; // => true
```

## See Also

[`ConservativeConvectionPDETerm`](ConservativeConvectionPDETerm.md) for the divergence form, and [`DiffusionPDETerm`](DiffusionPDETerm.md).
