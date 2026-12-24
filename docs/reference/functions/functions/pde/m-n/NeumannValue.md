# NeumannValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
NeumannValue(value: PDECoeffValue, predicate: 'all' | boolean | ((x: number, y: number, z?: number) => boolean) = 'all', robinCoeff?: PDECoeffValue, equationIndex?: number): PDENeumannDescriptor
```

**See Also:** [`ConservativeConvectionPDETerm`](../a-d/ConservativeConvectionPDETerm.md) · [`ConvectionPDETerm`](../a-d/ConvectionPDETerm.md) · [`DerivativePDETerm`](../a-d/DerivativePDETerm.md) · [`DiffusionPDETerm`](../a-d/DiffusionPDETerm.md) · [`DirichletCondition`](../a-d/DirichletCondition.md) · [`Inactive`](../g-l/Inactive.md) · [`PeriodicBoundaryCondition`](../p-r/PeriodicBoundaryCondition.md)
<!-- END GENERATED -->

Wolfram-style `NeumannValue[g, predicate]` flux boundary descriptor.

## Details

- `NeumannValue(value, predicate?, robinCoeff?, equationIndex?)` builds a frozen descriptor with `kind: 'NeumannValue'`, representing the natural flux `g` on the boundary subset where the predicate holds.
- `robinCoeff` adds the generalized Robin stiffness `q` of `n · (c ∇u) + q u = g`; with `q = 0` it is the plain Neumann condition.
- `value` may be a scalar, a vector, or a callback; the predicate defaults to `'all'`.

## Examples

### Basic Examples

```ts
const d = NeumannValue(1, (x) => x === 0);
d.kind; // => 'NeumannValue'
d.value; // => 1
```

### Scope

```ts
const d = NeumannValue(2, 'all', 0.5);
d.robinCoeff; // => 0.5
d.predicate; // => 'all'
```

## See Also

[`DirichletCondition`](../a-d/DirichletCondition.md) for the prescribed-value boundary.
