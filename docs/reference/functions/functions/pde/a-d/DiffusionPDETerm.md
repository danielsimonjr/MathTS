# DiffusionPDETerm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
DiffusionPDETerm(vars: PDEVariablesInput, diffusionCoeff: PDECoeffValue = 1): PDETermDescriptor
```

**See Also:** [`ConservativeConvectionPDETerm`](ConservativeConvectionPDETerm.md) · [`ConvectionPDETerm`](ConvectionPDETerm.md) · [`DerivativePDETerm`](DerivativePDETerm.md) · [`DirichletCondition`](DirichletCondition.md) · [`Inactive`](../g-l/Inactive.md) · [`NeumannValue`](../m-n/NeumannValue.md) · [`PeriodicBoundaryCondition`](../p-r/PeriodicBoundaryCondition.md)
<!-- END GENERATED -->

Wolfram-style diffusion term descriptor `-∇·(c ∇u)`.

## Details

- `DiffusionPDETerm(vars, diffusionCoeff?)` builds a frozen descriptor with `kind: 'DiffusionPDETerm'`; `vars` accepts the `{ dependent, independent, time? }` object or the Wolfram tuple `['u', ['x', 'y'], 't']`.
- The descriptor carries the normalized `variables`, the `coefficient` (default `1`) and the `symbolicForm` `Inactive[Div][-1 * Inactive[Grad][u, {x, y}], {x, y}]` for a coefficient of `1`.
- The coefficient may be a constant, a function of the location, or an interpolation handle.

## Examples

### Basic Examples

```ts
const d = DiffusionPDETerm(['u', ['x', 'y']]);
d.kind; // => 'DiffusionPDETerm'
d.coefficient; // => 1
```

### Scope

```ts
const d = DiffusionPDETerm({ dependent: 'u', independent: ['x', 'y'], time: 't' });
d.variables.independent.join(','); // => 'x,y'
d.variables.time; // => 't'
```

## See Also

[`ConvectionPDETerm`](ConvectionPDETerm.md), [`ReactionPDETerm`](../p-r/ReactionPDETerm.md), and [`SourcePDETerm`](../s-w/SourcePDETerm.md).
