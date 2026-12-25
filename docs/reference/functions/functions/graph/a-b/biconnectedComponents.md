# biconnectedComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/biconnected-dominators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/biconnected-dominators.ts)

**Surfaces:** functions export

**Usage**

```ts
biconnectedComponents(input: GraphInput): BiconnectedComponentsResult
```

**See Also:** [`bcTree`](bcTree.md) · [`cycleBasis`](../c/cycleBasis.md) · [`dominatorTreeGraph`](../d/dominatorTreeGraph.md) · [`dominatorVertexList`](../d/dominatorVertexList.md) · [`matchPairs`](../m-o/matchPairs.md)
<!-- END GENERATED -->

Biconnected components and articulation points of an undirected graph (MATLAB `biconncomp`).

## Details

- Runs Tarjan's depth-first search and returns `{ bins, cutVertices, components }`.
- `cutVertices` lists the articulation points in ascending order; `components` holds the blocks, each with its vertices and edges.
- A path of four vertices has two articulation points and three blocks.
- A directed graph is read as undirected.

## Examples

### Basic Examples

```ts
const b = biconnectedComponents(pathGraph(4));
b.cutVertices; // => [1,2]
b.components.length; // => 3
```

## See Also

[`bcTree`](bcTree.md), [`cycleBasis`](../c/cycleBasis.md).
