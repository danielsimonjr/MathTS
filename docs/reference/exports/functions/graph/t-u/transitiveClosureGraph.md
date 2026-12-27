# transitiveClosureGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
transitiveClosureGraph(input: GraphInput): Graph
```

**See Also:** [`isMixedGraph`](../i-2/isMixedGraph.md) · [`isPathGraph`](../i-2/isPathGraph.md) · [`isSimpleGraph`](../i-2/isSimpleGraph.md) · [`isTreeGraph`](../i-2/isTreeGraph.md) · [`isUndirectedGraph`](../i-2/isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveReductionGraph`](transitiveReductionGraph.md)
<!-- END GENERATED -->

Transitive closure: an edge wherever a path leads.

## Details

- Adds an edge `u` → `v` whenever a path of one or more edges joins the two vertices.
- The result keeps the kind of the input, so an undirected graph becomes complete within each component.
- A directed chain of three becomes the complete acyclic graph on three vertices.
- [`transClosure`](transClosure.md) returns a matrix for a matrix input.

## Examples

### Basic Examples

```ts
numEdges(transitiveClosureGraph(digraph([0, 1], [1, 2]))); // => 3
```

## See Also

[`transClosure`](transClosure.md), [`transitiveReductionGraph`](transitiveReductionGraph.md), [`graphPower`](../g-1/graphPower.md).
