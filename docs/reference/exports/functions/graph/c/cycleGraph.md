# cycleGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-generators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-generators.ts)

**Surfaces:** functions export

**Usage**

```ts
cycleGraph(n: number, options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`buckyballGraph`](../a-b/buckyballGraph.md) · [`butterflyGraph`](../a-b/butterflyGraph.md) · [`cayleyGraph`](cayleyGraph.md) · [`circulantGraph`](circulantGraph.md) · [`completeGraph`](completeGraph.md) · [`completeKaryTree`](completeKaryTree.md) · [`deBruijnGraph`](../d/deBruijnGraph.md) · [`randomGraph`](../p-r/randomGraph.md)
<!-- END GENERATED -->

Construct a cycle graph $C_n$ on `n` vertices.

## Details

- The vertices sit on one ring, and each vertex joins its two neighbours, so the edge count is `n` for `n >= 3`.
- `n` must be a non-negative integer; `cycleGraph(0)` is the empty graph.
- `options.directed` builds a [`digraph`](../d/digraph.md) with the ring traversed in one direction.
- The small orders are special: `n = 1` holds one self-loop, and `n = 2` holds two parallel edges (undirected) or the two opposite arcs (directed).

## Examples

### Basic Examples

```ts
const c = cycleGraph(5);
numNodes(c); // => 5
numEdges(c); // => 5
```

### Possible Issues

```ts
cycleGraph(1);
numEdges(cycleGraph(1)); // => 1
numEdges(cycleGraph(2)); // => 2
```

## See Also

[`pathGraph`](../p-r/pathGraph.md), [`completeGraph`](completeGraph.md), [`circulantGraph`](circulantGraph.md).
