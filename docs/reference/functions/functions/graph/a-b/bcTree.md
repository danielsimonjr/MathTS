# bcTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/biconnected-dominators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/biconnected-dominators.ts)

**Surfaces:** functions export

**Usage**

```ts
bcTree(input: GraphInput): BlockCutTreeResult
```

**See Also:** [`biconnectedComponents`](biconnectedComponents.md) · [`cycleBasis`](../c/cycleBasis.md) · [`dominatorTreeGraph`](../d/dominatorTreeGraph.md) · [`dominatorVertexList`](../d/dominatorVertexList.md) · [`matchPairs`](../m-o/matchPairs.md)
<!-- END GENERATED -->

Block-cut tree of an undirected graph (MATLAB `bctree`).

## Details

- Returns `{ tree, cutVertices, blocks, edgeBlocks }`.
- Cut-vertex nodes occupy indices `0 .. cutVertices.length - 1` and carry `attributes.kind === 'cut'`; block nodes follow and carry `'block'`.
- An edge joins a cut vertex to each block that contains it.
- The blocks and cut vertices come from [`biconnectedComponents`](biconnectedComponents.md).

## Examples

### Basic Examples

```ts
const t = bcTree(pathGraph(4));
numNodes(t.tree); // => 5
```

## See Also

[`biconnectedComponents`](biconnectedComponents.md), [`bcTree`](bcTree.md).
