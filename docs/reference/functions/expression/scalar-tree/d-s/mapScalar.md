# mapScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-structure.ts)

**Surfaces:** package root

**Usage**

```ts
mapScalar(node: ScalarNode, fn: (n: ScalarNode) => ScalarNode): ScalarNode
```

**See Also:** [`forEachScalar`](forEachScalar.md) · [`scalarCanonical`](scalarCanonical.md) · [`scalarCanonicalKey`](scalarCanonicalKey.md) · [`scalarComplexity`](scalarComplexity.md) · [`scalarDepth`](scalarDepth.md) · [`scalarEquals`](scalarEquals.md) · [`scalarSize`](scalarSize.md) · [`scalarSymbols`](scalarSymbols.md)
<!-- END GENERATED -->

Post-order immutable map over a scalar tree.

## Details

- Children are mapped first; `fn` then receives the node with those children, and its return value replaces the node. A replacement is not walked again.
- An unchanged child keeps the original reference; a node whose children are unchanged is returned as the same object. The input tree is never mutated, including a deep-frozen input.
- This is the rebuild the symbolic search uses to substitute; with [`forEachScalar`](forEachScalar.md) giving the visits and this giving the rebuilds, the pair covers both directions of a walk.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
const tree = b.op('+', [b.symbol('y'), b.op('*', [b.symbol('x'), b.symbol('x')])]);
const mapped = mapScalar(tree, (n) =>
  n.kind === 'symbol' && n.name === 'x' ? { kind: 'number', value: 9 } : n
);
scalarSize(mapped); // => 5
scalarSize(tree); // => 5
scalarSymbols(mapped).join(','); // => 'y'
```

## See Also

[`forEachScalar`](forEachScalar.md) visits without rebuilding, [`scalarSymbols`](scalarSymbols.md) reads the names a map rewrote, and [`scalarEquals`](scalarEquals.md) compares a mapped result with a target.
