# DirichletCondition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
DirichletCondition(value: PDECoeffValue, predicate: 'all' | boolean | ((x: number, y: number, z?: number) => boolean) = 'all', equationIndex?: number): PDEDirichletDescriptor
```

**See Also:** [`ConservativeConvectionPDETerm`](ConservativeConvectionPDETerm.md) · [`ConvectionPDETerm`](ConvectionPDETerm.md) · [`DerivativePDETerm`](DerivativePDETerm.md) · [`DiffusionPDETerm`](DiffusionPDETerm.md) · [`Inactive`](../g-l/Inactive.md) · [`NeumannValue`](../m-n/NeumannValue.md) · [`PeriodicBoundaryCondition`](../p-r/PeriodicBoundaryCondition.md)
<!-- END GENERATED -->

Wolfram-style `DirichletCondition[u == value, predicate]` descriptor.

## Details

- `DirichletCondition(value, predicate?, equationIndex?)` builds a frozen descriptor with `kind: 'DirichletCondition'`; the predicate is a boundary selector `(x, y, z?) => boolean` or the default `'all'`.
- `value` may be a number, a vector, or a callback `(location, state) => ...`.
- `equationIndex` (1-based) binds the condition to one equation of a coupled system.

## Examples

### Basic Examples

```ts
const d = DirichletCondition(0, (x, y) => x === 0);
d.kind; // => 'DirichletCondition'
d.value; // => 0
```

### Scope

```ts
const d = DirichletCondition(0);
d.predicate; // => 'all'
```

## See Also

[`NeumannValue`](../m-n/NeumannValue.md) for the natural (flux) boundary, and [`PeriodicBoundaryCondition`](../p-r/PeriodicBoundaryCondition.md).
