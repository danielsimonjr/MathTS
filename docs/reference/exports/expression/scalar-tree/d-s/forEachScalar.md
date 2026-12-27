# forEachScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-structure.ts)

**Surfaces:** package root

**Usage**

```ts
forEachScalar(node: ScalarNode, visit: (n: ScalarNode, depth: number) => void): void
```

**See Also:** [`mapScalar`](mapScalar.md) · [`scalarCanonical`](scalarCanonical.md) · [`scalarCanonicalKey`](scalarCanonicalKey.md) · [`scalarComplexity`](scalarComplexity.md) · [`scalarDepth`](scalarDepth.md) · [`scalarEquals`](scalarEquals.md) · [`scalarSize`](scalarSize.md) · [`scalarSymbols`](scalarSymbols.md)
<!-- END GENERATED -->

Preorder walk over a scalar tree, visiting the root first at depth 0.

## Details

- The root is visited first at depth 0, then each child left to right; a `call` node descends into its single argument and an `op` node into each argument. `depth` here is the preorder position: a leaf the walk visits at depth `d` sits at stored depth `d + 1` under [`scalarDepth`](scalarDepth.md).
- Anything that is not a `number`, `symbol`, `call` or `op` record throws `TypeError` before the visit runs.
- Every counting helper (size, complexity, symbols) walks with this.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
const tree = b.op('+', [b.symbol('y'), b.op('*', [b.symbol('x'), b.symbol('x')])]);
const kinds = [];
forEachScalar(tree, (n, d) => kinds.push(`${n.kind}@${d}`));
kinds.join(','); // => 'op@0,symbol@1,op@1,symbol@2,symbol@2'
```

## See Also

[`mapScalar`](mapScalar.md) rebuilds instead of visits, [`scalarDepth`](scalarDepth.md) is the stored-depth reading of the same walk, and [`scalarSize`](scalarSize.md) counts it.
