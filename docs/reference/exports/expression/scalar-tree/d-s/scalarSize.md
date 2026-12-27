# scalarSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-structure.ts)

**Surfaces:** package root

**Usage**

```ts
scalarSize(node: ScalarNode): number
```

**See Also:** [`forEachScalar`](forEachScalar.md) · [`mapScalar`](mapScalar.md) · [`scalarCanonical`](scalarCanonical.md) · [`scalarCanonicalKey`](scalarCanonicalKey.md) · [`scalarComplexity`](scalarComplexity.md) · [`scalarDepth`](scalarDepth.md) · [`scalarEquals`](scalarEquals.md) · [`scalarSymbols`](scalarSymbols.md)
<!-- END GENERATED -->

Number of nodes in a scalar tree.

## Details

- Counts every `number`, `symbol`, `call` and `op` record once, preorder. An empty `+` is one node. The enumeration budget and the grammar's `maxSize` read this value.
- The tree is stored as it stands: `-` and `/` keep their stored shape until [`scalarCanonical`](scalarCanonical.md) folds them.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
const tree = b.op('+', [b.symbol('y'), b.op('*', [b.symbol('x'), b.symbol('x')])]);
scalarSize(tree); // => 5
scalarSize(b.number(1)); // => 1
```

## See Also

[`scalarDepth`](scalarDepth.md) counts the levels, [`scalarComplexity`](scalarComplexity.md) counts with weights, and [`forEachScalar`](forEachScalar.md) is the walk the count runs over.
