# completeGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-generators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-generators.ts)

**Surfaces:** functions export

**Usage**

```ts
completeGraph(nOrParts: number | readonly number[], options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`buckyballGraph`](../a-b/buckyballGraph.md) · [`butterflyGraph`](../a-b/butterflyGraph.md) · [`cayleyGraph`](cayleyGraph.md) · [`circulantGraph`](circulantGraph.md) · [`completeKaryTree`](completeKaryTree.md) · [`cycleGraph`](cycleGraph.md) · [`deBruijnGraph`](../d/deBruijnGraph.md) · [`randomGraph`](../p-r/randomGraph.md)
<!-- END GENERATED -->

Construct a complete graph $K_n$ or a complete multipartite graph $K_{n_1, n_2, \dots}$.

## Details

- `completeGraph(n)` joins every pair of the `n` vertices with one edge, so the edge count is $n(n-1)/2$.
- `completeGraph([n1, n2, ...])` joins every vertex of one part to every vertex of another part and keeps each part independent, so the edge count is the sum of the cross products.
- `options.directed` builds a [`digraph`](../d/digraph.md) instead; every unordered pair then becomes two edges.
- The vertex count must be a non-negative integer, and the allocation size is checked before the edges are built.

## Examples

### Basic Examples

```ts
const k5 = completeGraph(5);
numNodes(k5); // => 5
numEdges(k5); // => 10
```

### Scope

```ts
const k = completeGraph([2, 3]);
numNodes(k); // => 5
numEdges(k); // => 6
```

### Properties and Relations

A directed complete graph holds both orientations of each pair:

```ts
const d = completeGraph(3, { directed: true });
numEdges(d); // => 6
```

## See Also

[`completeKaryTree`](completeKaryTree.md), [`cycleGraph`](cycleGraph.md), [`graphComplement`](../g-1/graphComplement.md).
