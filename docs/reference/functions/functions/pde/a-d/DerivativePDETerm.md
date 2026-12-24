# DerivativePDETerm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
DerivativePDETerm(vars: PDEVariablesInput, orders: number[], coeff: PDECoeffValue = 1): PDETermDescriptor
```

**See Also:** [`ConservativeConvectionPDETerm`](ConservativeConvectionPDETerm.md) · [`ConvectionPDETerm`](ConvectionPDETerm.md) · [`DiffusionPDETerm`](DiffusionPDETerm.md) · [`DirichletCondition`](DirichletCondition.md) · [`Inactive`](../g-l/Inactive.md) · [`NeumannValue`](../m-n/NeumannValue.md) · [`PeriodicBoundaryCondition`](../p-r/PeriodicBoundaryCondition.md)
<!-- END GENERATED -->

Wolfram-style derivative term descriptor `coeff · ∂^|orders| u / ∂x₁^orders[0] …`.

## Details

- `DerivativePDETerm(vars, orders, coeff?)` builds a frozen descriptor with `kind: 'DerivativePDETerm'`; `orders` is one non-negative integer per independent variable, and `coeff` (default `1`) multiplies the mixed partial.
- The `symbolicForm` renders as `1 * D[u, {x^2}]` for a second `x`-derivative of `u` with coefficient `1`.
- An empty `orders` array throws; `vars` accepts the object or the Wolfram tuple.

## Examples

### Basic Examples

```ts
const d = DerivativePDETerm(['u', ['x']], [2]);
d.kind; // => 'DerivativePDETerm'
d.orders; // => [2]
```

## See Also

[`DiffusionPDETerm`](DiffusionPDETerm.md) for the divergence-of-gradient special case.
