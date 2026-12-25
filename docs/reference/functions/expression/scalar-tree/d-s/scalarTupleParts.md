# scalarTupleParts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-tuple.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-tuple.ts)

**Surfaces:** package root

**Usage**

```ts
scalarTupleParts(node: ScalarNode): readonly ScalarNode[] | undefined
```

**See Also:** [`scalarTuple`](scalarTuple.md)
<!-- END GENERATED -->

The parts of a tuple node, or `undefined` for any other node.

## Details

- Returns the `args` of a node that [`scalarTuple`](scalarTuple.md) built: a reader that strips the `#tupleN` wrapper from a record of trees kept as one node. A plain symbol, call or operator node returns `undefined`.
- The parts array is the stored one (the same reference), so a caller changes parts by rebuilding with [`mapScalar`](mapScalar.md) or writes a fresh tuple.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
const tup = scalarTuple([b.symbol('x'), b.symbol('x')]);
scalarTupleParts(tup) === tup.args; // => true
scalarTupleParts(b.symbol('x')); // => undefined
```

## See Also

[`scalarTuple`](scalarTuple.md) builds the wrapper this reads, and [`scalarCanonicalKey`](scalarCanonicalKey.md) is the key the wrapper's parts sort under.
