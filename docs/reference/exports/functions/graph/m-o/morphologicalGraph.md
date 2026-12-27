# morphologicalGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/morphological-graph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/morphological-graph.ts)

**Surfaces:** functions export

**Usage**

```ts
morphologicalGraph(image: NativeMatrixInput<number[][]>, options: MorphologicalGraphOptions = {}): Graph
```

<!-- END GENERATED -->

Graph of the branches of the shapes in a binary image.

## Details

- The shapes are thinned to one-pixel lines; end pixels, isolated pixels and groups of touching branch pixels become the vertices, and each line between them an edge.
- A closed line without a branch becomes one vertex with a loop, so a small isolated blob gives one vertex and no edge.
- A vertex carries its pixels in `attributes.pixels` and the mean position in `attributes.coordinates`; an edge carries its pixel count as the weight.
- `options` selects the threshold and whether to thin.

## Examples

### Basic Examples

```ts
const g = morphologicalGraph([
  [1, 0, 1],
  [0, 1, 0],
  [0, 1, 0],
]);
numNodes(g); // => 1
g.nodes[0].attributes.pixels; // => [[0,0],[0,2],[1,1],[2,1]]
```

## See Also

[`moleculeGraph`](moleculeGraph.md), [`graphLayout`](../g-1/graphLayout.md), [`planarGraph`](../p-r/planarGraph.md).
