# buildDependencyGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/graph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/graph.ts)

**Surfaces:** package root

**Usage**

```ts
buildDependencyGraph(cells: Cell[]): DependencyGraph
```

**See Also:** [`detectCycles`](detectCycles.md) · [`getAncestors`](getAncestors.md) · [`getDependents`](getDependents.md) · [`toDOT`](toDOT.md) · [`toMermaid`](toMermaid.md) · [`topologicalSort`](topologicalSort.md)
<!-- END GENERATED -->

Build the dependency graph of a cell list.

## Details

- `buildDependencyGraph(cells)` returns a graph with a node per cell: each node carries `dependencies` (the cell's `dependsOn` ids) and `dependents` (the ids of the cells that depend on it), and `executionOrder` orders every cell so a dependency runs before its dependents.
- A node is built for every cell. A `depends_on` id that names no cell contributes no edge and stays a plain dependency of its cell; the parser and the executor validate the references before or after a graph is built.
- The traversal is an iterative post-order walk, so a deep dependency chain cannot overflow the call stack.

## Examples

### Basic Examples

```ts
const cells = [
  { id: 'a', type: 'code', content: '1' },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
  { id: 'c', type: 'code', content: 'b', dependsOn: ['b'] },
];
const graph = buildDependencyGraph(cells);
graph.executionOrder; // => ['a', 'b', 'c']
graph.nodes.get('a').dependents; // => ['b']
graph.nodes.get('b').dependencies; // => ['a']
```

### Scope

A cell with no dependencies has no dependents and runs first:

```ts
const cells = [{ id: 'a', type: 'code', content: '1' }];
const graph = buildDependencyGraph(cells);
graph.executionOrder; // => ['a']
graph.nodes.get('a').dependencies; // => []
```

## See Also

[`topologicalSort`](topologicalSort.md) computes the execution order of the nodes. [`getAncestors`](getAncestors.md) and [`getDependents`](getDependents.md) walk the graph. [`detectCycles`](detectCycles.md) checks it for rings. [`toMermaid`](toMermaid.md) and [`toDOT`](toDOT.md) render it.
