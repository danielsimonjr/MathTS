# topologicalSort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/graph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/graph.ts)

**Surfaces:** package root

**Usage**

```ts
topologicalSort(nodes: Map<string, DependencyNode>): string[]
```

**See Also:** [`buildDependencyGraph`](buildDependencyGraph.md) · [`detectCycles`](detectCycles.md) · [`getAncestors`](getAncestors.md) · [`getDependents`](getDependents.md) · [`toDOT`](toDOT.md) · [`toMermaid`](toMermaid.md)
<!-- END GENERATED -->

Sort dependency-graph nodes into execution order.

## Details

- `topologicalSort(nodes)` returns the node ids in post-order of a depth-first walk, so every id comes after the ids it depends on. The walk visits the nodes in map order and follows the `dependencies` of each node.
- The walk is iterative with an explicit stack, so a deep chain cannot overflow the call stack, and the visited set stops a second visit. A cycle terminates, and each node of it is emitted once.
- The result is the `executionOrder` of `buildDependencyGraph(cells)` when the two are built from the same cells.

## Examples

### Basic Examples

```ts
const cells = [
  { id: 'a', type: 'code', content: '1' },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
];
const nodes = buildDependencyGraph(cells).nodes;
topologicalSort(nodes); // => ['a', 'b']
```

### Scope

The order of three independent nodes follows the map order:

```ts
const cells = [
  { id: 'x', type: 'code', content: '1' },
  { id: 'y', type: 'code', content: '2' },
];
const nodes = buildDependencyGraph(cells).nodes;
topologicalSort(nodes); // => ['x', 'y']
```

## See Also

[`buildDependencyGraph`](buildDependencyGraph.md) builds the nodes map and its `executionOrder`. [`getAncestors`](getAncestors.md) filters one order to the closure of a cell.
