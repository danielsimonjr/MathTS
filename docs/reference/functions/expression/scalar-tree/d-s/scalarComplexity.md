# scalarComplexity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-structure.ts)

**Surfaces:** package root

**Usage**

```ts
scalarComplexity(node: ScalarNode, weights?: ScalarComplexityWeights): number
```

**See Also:** [`forEachScalar`](forEachScalar.md) · [`mapScalar`](mapScalar.md) · [`scalarCanonical`](scalarCanonical.md) · [`scalarCanonicalKey`](scalarCanonicalKey.md) · [`scalarDepth`](scalarDepth.md) · [`scalarEquals`](scalarEquals.md) · [`scalarSize`](scalarSize.md) · [`scalarSymbols`](scalarSymbols.md)
<!-- END GENERATED -->

Weighted node count of a scalar tree.

## Details

- By default the weight of every node is `1`, so the value equals [`scalarSize`](scalarSize.md). The `weights` argument changes it per kind: a `symbol` entry is one number for every name or a per-name record (an absent name weighs 1), and `op`/`call` entries key on the stored names (the lowered name `log`, the operator `*`); unknown keys are ignored at walk time.
- A numeric entry from the operator registry is used when a stored `op`/`call` has no caller weight: an entry's own `complexity` field. The sum is rounded with `Math.round`, so weighted sums can tie ([`scalarCanonicalKey`](scalarCanonicalKey.md) is the exact comparison).
- The tree is stored as it stands: `-` and `/` are not rewritten before the walk.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
const tree = b.op('+', [b.symbol('y'), b.op('*', [b.symbol('x'), b.symbol('x')])]);
scalarComplexity(tree); // => 5
scalarComplexity(tree, { symbol: { x: 2 } }); // => 7
scalarComplexity(b.symbol('constructor')); // => 1
```

## See Also

[`scalarSize`](scalarSize.md) is the unweighted count, [`scalarDepth`](scalarDepth.md) counts the levels, and [`scalarSymbols`](scalarSymbols.md) reads the names the `symbol` weights key on.
