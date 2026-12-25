# scalarTuple

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-tuple.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-tuple.ts)

**Surfaces:** package root

**Usage**

```ts
scalarTuple(parts: readonly ScalarNode[]): ScalarNode
```

**See Also:** [`scalarTupleParts`](scalarTupleParts.md)
<!-- END GENERATED -->

Put several scalar trees into one node.

## Details

- The parts stay whole in `args`; the wrapper's operator name is `#tupleN` with the part count, and that name is no identifier, so no grammar, formula or custom operator can hold it.
- A tuple has no value: evaluation reports it as invalid. Its metrics are the plain tree metrics ([`scalarSize`](scalarSize.md) counts the wrapper plus the parts, [`scalarDepth`](scalarDepth.md) the deepest part plus the wrapper).
- `scalarTuple([])` throws `RangeError` before any node is built.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
const tup = scalarTuple([b.symbol('x'), b.number(2)]);
scalarTupleParts(tup).length; // => 2
scalarSize(tup); // => 3
scalarDepth(tup); // => 2
```

## See Also

[`scalarTupleParts`](scalarTupleParts.md) reads the parts back, and [`enumerateScalars`](enumerateScalars.md) is the search that keeps a record of trees as one node.
