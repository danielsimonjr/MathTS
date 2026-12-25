# scalarSymbols

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-structure.ts)

**Surfaces:** package root

**Usage**

```ts
scalarSymbols(node: ScalarNode): readonly string[]
```

**See Also:** [`forEachScalar`](forEachScalar.md) · [`mapScalar`](mapScalar.md) · [`scalarCanonical`](scalarCanonical.md) · [`scalarCanonicalKey`](scalarCanonicalKey.md) · [`scalarComplexity`](scalarComplexity.md) · [`scalarDepth`](scalarDepth.md) · [`scalarEquals`](scalarEquals.md) · [`scalarSize`](scalarSize.md)
<!-- END GENERATED -->

The sorted unique symbol names of a scalar tree.

## Details

- Function names (`ln`, `sqrt`) and number literals are not symbols and never appear. The sort is UTF-16 code-unit order, so the list is stable for the same tree. Duplicates collapse.
- Together with [`scalarSize`](scalarSize.md) this is the identity of a search tree's variables: the grammar checks symbols against `variables` and `parameters` before any tree can build.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
const tree = b.op('+', [b.symbol('y'), b.op('*', [b.symbol('x'), b.symbol('x')])]);
scalarSymbols(tree).join(','); // => 'x,y'
scalarSymbols(b.call('ln', b.symbol('t'))).join(','); // => 't'
scalarSymbols(b.number(5)).length; // => 0
```

## See Also

[`forEachScalar`](forEachScalar.md) is the walk the set builds over, and [`scalarComplexity`](scalarComplexity.md) is the per-name weighting those names key on.
