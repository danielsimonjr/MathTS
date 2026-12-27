# circulantGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-generators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-generators.ts)

**Surfaces:** functions export

**Usage**

```ts
circulantGraph(n: number, jumps: number | readonly number[], options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`buckyballGraph`](../a-b/buckyballGraph.md) · [`butterflyGraph`](../a-b/butterflyGraph.md) · [`cayleyGraph`](cayleyGraph.md) · [`completeGraph`](completeGraph.md) · [`completeKaryTree`](completeKaryTree.md) · [`cycleGraph`](cycleGraph.md) · [`deBruijnGraph`](../d/deBruijnGraph.md) · [`randomGraph`](../p-r/randomGraph.md)
<!-- END GENERATED -->

Construct a circulant graph $C_n(j_1, j_2, \dots)$ from a set of jump offsets.

## Details

- Each vertex `i` joins `(i + j) mod n` for every jump `j`; an undirected graph also joins `(i - j) mod n`, and parallel edges are removed.
- `jumps` is one integer or an array of integers; each jump must be a safe integer, and `n` a non-negative integer.
- The vertex count is `n`; the edge count follows the distinct neighbour set of each vertex, so a jump that doubles another jump adds nothing.
- `options.directed` builds a [`digraph`](../d/digraph.md) and keeps only the `+j` arcs.

## Examples

### Basic Examples

```ts
const c = circulantGraph(8, [1, 3]);
numNodes(c); // => 8
numEdges(c); // => 16
```

### Scope

A single jump joins each vertex to two neighbours:

```ts
const c = circulantGraph(6, 2);
numEdges(c); // => 6
```

## See Also

[`cycleGraph`](cycleGraph.md), [`completeGraph`](completeGraph.md).
