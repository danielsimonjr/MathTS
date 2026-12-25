# detectCycles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/graph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/graph.ts)

**Surfaces:** package root

**Usage**

```ts
detectCycles(graph: DependencyGraph): string[][]
```

**See Also:** [`buildDependencyGraph`](buildDependencyGraph.md) · [`getAncestors`](getAncestors.md) · [`getDependents`](getDependents.md) · [`toDOT`](toDOT.md) · [`toMermaid`](toMermaid.md) · [`topologicalSort`](topologicalSort.md)
<!-- END GENERATED -->

Detect the circular dependencies of a dependency graph.

## Details

- `detectCycles(graph)` returns one list per cycle, each list holding the cell ids of the cycle in walk order. A graph with no cycle returns `[]`.
- The walk is an iterative depth-first walk with an explicit stack, so a long dependency ring cannot overflow the call stack, and each cycle is recorded from its first repeated id through the node that closed it.
- One node can close one cycle per back-edge, so a graph can return more than one cycle from one start cell.

## Examples

### Basic Examples

```ts
const graph = buildDependencyGraph([
  { id: 'a', type: 'code', content: 'b', dependsOn: ['b'] },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
]);
detectCycles(graph); // => [['a', 'b']]
```

### Scope

A graph with no cycle:

```ts
const graph = buildDependencyGraph([
  { id: 'a', type: 'code', content: '1' },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
]);
detectCycles(graph); // => []
```

A longer ring records the cycle from its first repeated id:

```ts
const graph = buildDependencyGraph([
  { id: 'a', type: 'code', content: 'c', dependsOn: ['c'] },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
  { id: 'c', type: 'code', content: 'b', dependsOn: ['b'] },
]);
detectCycles(graph); // => [['a', 'c', 'b']]
```

## See Also

[`buildDependencyGraph`](buildDependencyGraph.md) builds the graph the walk reads. The cell-editing functions ([`addCell`](addCell.md), [`editCell`](editCell.md)) refuse a change that introduces a cycle, so a workbook that parses clean stays clean.
