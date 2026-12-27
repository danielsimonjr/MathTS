# pathGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
pathGraph(vertices: number | readonly string[], options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`petersenGraph`](petersenGraph.md)
<!-- END GENERATED -->

Path graph on `n` vertices.

## Details

- Joins vertex `i` to `i + 1`, so the graph holds `n - 1` edges for `n >= 1`.
- `vertices` is a count, or a list of distinct names that gives the path order and the vertex names.
- `options.directed: true` orients every edge along the path.
- A non-number, non-array argument throws `TypeError`.

## Examples

### Basic Examples

```ts
numNodes(pathGraph(4)); // => 4
numEdges(pathGraph(4)); // => 3
```

### Scope

```ts
const p = pathGraph(['a', 'b', 'c']);
p.nodes.map((n) => n.name); // => ["a","b","c"]
findNode(p, 'c'); // => 2
```

## See Also

[`cycleGraph`](../c/cycleGraph.md), [`starGraph`](../s/starGraph.md), [`treeGraph`](../t-u/treeGraph.md).
