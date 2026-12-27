# graphProduct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-combinators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-combinators.ts)

**Surfaces:** functions export

**Usage**

```ts
graphProduct(first: GraphInput, second: GraphInput, kind: GraphProductKind = 'cartesian'): Graph
```

**See Also:** [`graphComplement`](graphComplement.md) · [`graphDifference`](graphDifference.md) · [`graphDisjointUnion`](graphDisjointUnion.md) · [`graphIntersection`](graphIntersection.md) · [`graphJoin`](graphJoin.md) · [`graphPower`](graphPower.md) · [`graphSum`](graphSum.md) · [`lineGraph`](../j-l/lineGraph.md)
<!-- END GENERATED -->

Product of two graphs under one of the standard rules.

## Details

- The vertices are the pairs `(i, j)`, indexed as `i * n2 + j`, with the pair in `attributes.pair`.
- `kind` selects `'cartesian'` (default), `'tensor'`, `'strong'` (also `'normal'`), `'lexicographic'`, `'conormal'` or `'modular'`.
- Edge weights and multiplicities are ignored, and a loop counts as adjacency of a vertex to itself.
- The product of two paths is their grid, and the product of a path with `K2` is a ladder.

## Examples

### Basic Examples

```ts
const p = graphProduct(pathGraph(3), pathGraph(4));
numNodes(p); // => 12
numEdges(p); // => 17
```

## See Also

[`graphPower`](graphPower.md), [`gridGraph`](../g-2/gridGraph.md), [`hypercubeGraph`](../h/hypercubeGraph.md).
