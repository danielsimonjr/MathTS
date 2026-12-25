# buckyballGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-generators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-generators.ts)

**Surfaces:** functions export

**Usage**

```ts
buckyballGraph(): Graph
```

**See Also:** [`butterflyGraph`](butterflyGraph.md) · [`cayleyGraph`](../c/cayleyGraph.md) · [`circulantGraph`](../c/circulantGraph.md) · [`completeGraph`](../c/completeGraph.md) · [`completeKaryTree`](../c/completeKaryTree.md) · [`cycleGraph`](../c/cycleGraph.md) · [`deBruijnGraph`](../d/deBruijnGraph.md) · [`randomGraph`](../p-r/randomGraph.md)
<!-- END GENERATED -->

Construct the Buckyball graph, the truncated icosahedron $C_{60}$.

## Details

- Holds 60 vertices and 90 edges; the graph is 3-regular, planar, Hamiltonian and has diameter 9.
- Each vertex stores its exact truncated-icosahedron coordinate triple in `node.attributes.coordinates`, scaled so that the edge length is 2.
- The construction is deterministic: every call returns the same coordinates and the same edge order.

## Examples

### Basic Examples

```ts
const b = buckyballGraph();
numNodes(b); // => 60
numEdges(b); // => 90
```

### Scope

```ts
const b = buckyballGraph();
graphDegree(b, 0); // => 3
```

## See Also

[`petersenGraph`](../p-r/petersenGraph.md), [`hypercubeGraph`](../h/hypercubeGraph.md), [`torusGraph`](../t-u/torusGraph.md).
