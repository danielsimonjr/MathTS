# PeriodicBoundaryCondition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
PeriodicBoundaryCondition(relation: number | ((u: number) => number), predicate: (x: number, y: number, z?: number) => boolean, mapping: (point: number[]) => number[], offset = 0): PDEPeriodicDescriptor
```

**See Also:** [`ConservativeConvectionPDETerm`](../a-d/ConservativeConvectionPDETerm.md) · [`ConvectionPDETerm`](../a-d/ConvectionPDETerm.md) · [`DerivativePDETerm`](../a-d/DerivativePDETerm.md) · [`DiffusionPDETerm`](../a-d/DiffusionPDETerm.md) · [`DirichletCondition`](../a-d/DirichletCondition.md) · [`Inactive`](../g-l/Inactive.md) · [`NeumannValue`](../m-n/NeumannValue.md)
<!-- END GENERATED -->

Wolfram-style `PeriodicBoundaryCondition[relation, predicate, mapping]` descriptor.

## Details

- Builds a frozen descriptor with `kind: 'PeriodicBoundaryCondition'` enforcing `u(x) = relation(u(mapping(x))) + offset` on the boundary where `predicate(x)` holds.
- `relation` is a number or a function of the source value, `predicate` selects the boundary points, `mapping` maps a boundary point to its partner, and `offset` (default `0`) shifts the relation.
- Function-valued arguments are held by reference, so the serialized descriptor shows `kind` and `offset` alone.

## Examples

### Basic Examples

```ts
const d = PeriodicBoundaryCondition(
  (u) => u,
  (x) => x === 0,
  (p) => [1 - p[0]]
);
d.kind; // => 'PeriodicBoundaryCondition'
d.offset; // => 0
```

## See Also

[`DirichletCondition`](../a-d/DirichletCondition.md) and [`NeumannValue`](../m-n/NeumannValue.md).
