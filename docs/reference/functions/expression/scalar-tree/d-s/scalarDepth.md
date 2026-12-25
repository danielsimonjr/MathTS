# scalarDepth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-structure.ts)

**Surfaces:** package root

**Usage**

```ts
scalarDepth(node: ScalarNode): number
```

**See Also:** [`forEachScalar`](forEachScalar.md) · [`mapScalar`](mapScalar.md) · [`scalarCanonical`](scalarCanonical.md) · [`scalarCanonicalKey`](scalarCanonicalKey.md) · [`scalarComplexity`](scalarComplexity.md) · [`scalarEquals`](scalarEquals.md) · [`scalarSize`](scalarSize.md) · [`scalarSymbols`](scalarSymbols.md)
<!-- END GENERATED -->

Stored depth of a scalar tree: a leaf is 1.

## Details

- A number or a symbol is `1`; a call is `1 + scalarDepth(arg)`; an operator is `1 + max(child depths)`, or `1` when it has no children. An empty `+` therefore reads depth `1` though [`scalarSize`](scalarSize.md) reads `1` node.
- The enumeration budget and the grammar checks read this value against `grammar.maxDepth`.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
const tree = b.op('+', [b.symbol('y'), b.op('*', [b.symbol('x'), b.symbol('x')])]);
scalarDepth(tree); // => 3
scalarDepth(b.symbol('x')); // => 1
scalarDepth(b.op('+', [])); // => 1
```

## See Also

[`scalarSize`](scalarSize.md) counts the nodes instead of the levels, [`forEachScalar`](forEachScalar.md) reports the preorder position of every node, and [`scalarGrammarAccepts`](scalarGrammarAccepts.md) enforces this against `maxDepth`.
